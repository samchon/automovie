import type {
  IAutoMovieRigAxis,
  IAutoMovieRigJointMotion,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPosedRig } from "./IPosedRig";
import type { IPreparedRigPoser } from "./IPreparedRigPoser";
import { prepareRigFollowing } from "./prepareRigFollowing";
import { prepareRigFollowingDemand } from "./prepareRigFollowingDemand";
import { prepareRigPoser } from "./prepareRigPoser";

const X = { x: 1, y: 0, z: 0 };
const Y = { x: 0, y: 1, z: 0 };
const Z = { x: 0, y: 0, z: 1 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const FREE = { range: null, rest: 0 } as const;

type Link = readonly [id: string, parent: string, motion?: IAutoMovieRigJointMotion];

/** A hinge about Z on each link, a metre along X from the one that carries it. */
const HINGE: IAutoMovieRigAxis = { id: "bend", motion: "turn", direction: Z, ...FREE };
const hinges = (...axes: readonly IAutoMovieRigAxis[]): IAutoMovieRigJointMotion => ({ type: "axes", axes });

/** A hip with a chest, which carries two arms, and with a leg. */
const BODY: readonly Link[] = [
  ["chest", "hip"], ["left", "chest"], ["hand", "left"], ["right", "chest"], ["leg", "hip"], ["foot", "leg"], ["toe", "foot"],
];

function skinOf(
  links: readonly Link[],
  more: Partial<IAutoMovieSkinRig["rig"]> = {},
  beside: Pick<IAutoMovieSkinRig, "twists" | "floors"> = {},
): IAutoMovieSkinRig {
  return {
    root: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    rig: {
      type: "rig", id: "body",
      links: ["hip", ...links.map(([id]) => id)].map((id) => ({ id, mass: null, solids: [] })),
      joints: links.map(([id, parent, motion = hinges(HINGE)]) => (
        { id, parent, child: id, frame: { position: X, rotation: STILL }, motion })),
      ...more,
    },
    ...beside,
  };
}

/**
 * Assert the coordinates by the ids of their joints and channels, and that no other one changes a
 * bit of the asked frame while all of them are away from rest.
 */
function assertDemand(
  drawn: IAutoMovieSkinRig,
  lead: IPreparedRigPoser,
  link: string,
  expected: readonly string[],
): void {
  const poser: IPreparedRigPoser = prepareRigPoser(drawn);
  const number: number = poser.rig.links.findIndex(({ id }) => id === link);
  const found: readonly number[] = prepareRigFollowingDemand(poser, lead, drawn)({ links: [number], coordinates: [] });
  const { coordinates } = lead.rig;
  assert.deepEqual(found.map((one) => coordinates[one]!.of), expected, link);

  const follow = prepareRigFollowing(poser, lead);
  const frameWith = (moved: number): readonly number[] => {
    const posed: IPosedRig = follow(lead.pose({
      root: null,
      values: coordinates.map(({ of, axis }, one) => (
        { coordinate: axis === null ? { of } : { of, axis }, value: one === moved ? -12 : -5 })),
    }));
    return Array.from(posed.frames.subarray(7 * number, 7 * number + 7));
  };
  const before: readonly number[] = frameWith(-1);
  coordinates.forEach(({ of }, one): void => {
    if (!found.includes(one))
      assert.ok(frameWith(one).every((value, slot) => Object.is(value, before[slot])), `${link} by ${of}`);
  });
}

describe("prepareRigFollowingDemand", (): void => {
  const lead: IPreparedRigPoser = prepareRigPoser(skinOf(BODY));

  test("a shared link and one that only the drawn rig has stand by the joints from the root to them", (): void => {
    const drawn: IAutoMovieSkinRig = skinOf([...BODY, ["ring", "hand"]]);
    assertDemand(drawn, lead, "hip", []);
    assertDemand(drawn, lead, "left", ["chest", "left"]);
    assertDemand(drawn, lead, "ring", ["chest", "left", "hand"]);
  });

  test("a link that follows a joint elsewhere stands by that one too, and nothing beside it does", (): void => {
    const drawn: IAutoMovieSkinRig = skinOf([...BODY, ["lid", "chest"]], {
      channels: [{ id: "swell", unit: "share", range: null, rest: 0 }],
      couplings: [["lid", "leg"], ["swell", "hand"]].map(([follower, leader]) => ({
        type: "table" as const, id: follower!, leader: { of: leader! }, follower: { of: follower! },
        rows: [{ leader: -90, follower: -45 }, { leader: 90, follower: 45 }],
      })),
    });
    assertDemand(drawn, lead, "lid", ["chest", "leg"]);
    // A value that follows is read off the links on both sides of the joint that leads it.
    const poser: IPreparedRigPoser = prepareRigPoser(drawn);
    const read = prepareRigFollowingDemand(poser, lead, drawn);
    assert.deepEqual(
      read({ links: [], coordinates: [poser.numberOf({ of: "swell" })] }).map((one) => lead.rig.coordinates[one]!.of),
      ["chest", "left", "hand"],
    );
    assert.deepEqual(read({ links: [], coordinates: [] }), []);
  });

  test("a shared link with an axis that follows a channel stands by the channel, with all that hangs on it", (): void => {
    const channels = ["aside", "blink"].map((id) => ({ id, unit: "share" as const, range: null, rest: 0 }));
    const jaw: readonly Link[] = [["jaw", "chest"], ["chin", "jaw"]];
    const other: IPreparedRigPoser = prepareRigPoser(skinOf([...BODY, ...jaw], { channels }));
    const drawn: IAutoMovieSkinRig = skinOf(
      [...BODY, ["jaw", "chest", hinges(HINGE, { ...HINGE, id: "side", direction: Y })], jaw[1]!],
      {
        channels,
        couplings: [{
          type: "sum", id: "push", range: { least: 0, most: 0 }, holds: { of: "jaw", axis: "side" },
          terms: [{ coordinate: { of: "jaw", axis: "side" }, factor: 1 }, { coordinate: { of: "aside" }, factor: -10 }],
        }],
      },
    );
    assertDemand(drawn, other, "jaw", ["chest", "jaw", "aside"]);
    assertDemand(drawn, other, "chin", ["chest", "jaw", "chin", "aside"]);
    assertDemand(drawn, other, "right", ["chest", "right"]);
  });

  test("a spread twist stands by the far end of its segment", (): void => {
    const drawn: IAutoMovieSkinRig = skinOf([...BODY, ["roll", "left"]], {}, {
      twists: [{ follower: { of: "roll" }, segment: "left", parent: "chest", end: "hand", fraction: 0.5 }],
    });
    assertDemand(drawn, lead, "roll", ["chest", "left", "hand"]);
    assertDemand(drawn, lead, "left", ["chest", "left"]);
  });

  test("a link on a floor stands by its whole chain, all that hangs on it and the ceiling", (): void => {
    const drawn: IAutoMovieSkinRig = skinOf(BODY, {}, {
      floors: [{
        normal: Y, offset: -0.05, chain: ["leg", "foot"].map((of) => ({ coordinate: { of }, clearance: 0 })),
        end: { position: { x: 3, y: 0, z: 0 }, clearance: 0 },
        points: [{ position: { x: 3, y: 0, z: 0 }, links: ["foot"], weights: [1] }],
        ceiling: { link: "chest", normal: { x: 0, y: -1, z: 0 }, offset: -5 },
      }],
    });
    for (const link of ["leg", "foot", "toe"]) assertDemand(drawn, lead, link, ["chest", "leg", "foot", "toe"]);
    assertDemand(drawn, lead, "hand", ["chest", "left", "hand"]);
  });

  test("a swing that follows goes on with a range that gives back elsewhere, and alone stands by its leader", (): void => {
    const ball: IAutoMovieRigJointMotion = { type: "ball", axis: Y, side: X, x: FREE, y: FREE, twist: FREE };
    const drawnWith = (shared: boolean): IAutoMovieSkinRig => skinOf([...BODY, ["eye", "chest", ball]], {
      couplings: [
        {
          type: "table", id: "look", leader: { of: "left" }, follower: { of: "eye", axis: "x" },
          rows: [{ leader: -90, follower: -45 }, { leader: 90, follower: 45 }],
        },
        ...(shared ? [{
          type: "sum" as const, id: "reach", range: { least: -8, most: 20 },
          terms: ["right", "leg"].map((of) => ({ coordinate: { of }, factor: 1 })),
        }] : []),
      ],
    });
    assertDemand(drawnWith(false), lead, "eye", ["chest", "left"]);
    assertDemand(drawnWith(true), lead, "eye", ["chest", "left", "right", "leg"]);
    assertDemand(drawnWith(true), lead, "hand", ["chest", "left", "hand"]);
  });
});
