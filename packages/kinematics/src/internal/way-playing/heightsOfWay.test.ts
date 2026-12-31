import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieRig,
  IAutoMovieRigSolidGround,
  IAutoMovieStagedState,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layFirstWay } from "../test/layFirstWay";
import { ropeSpot } from "../test/ropeSpot";
import { stageRopeBridge } from "../test/stageRopeBridge";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { withTimed } from "../test/trial/withTimed";

const HALF = { x: 0.1, y: 0.1, z: 0.1 };

/** A ground of 4 m width along Z that rises by its slope, with its middle at a place on X and its end on Z. */
const strip = (id: string, x: number, slopeZ: number, end: number = 20): IAutoMovieRigSolidGround => ({
  kind: "terrain", id, material: "surface",
  ground: {
    kind: "ground", spaceId: "land", surfaceId: id, key: id, holes: [],
    rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ },
    boundary: [{ x: x - 2, z: -20 }, { x: x + 2, z: -20 }, { x: x + 2, z: end }, { x: x - 2, z: end }],
  },
});

/** Metres that a cart has risen after a straight route of 10 m, which begins at a place on X. */
const riseOf = (x: number, onto: readonly string[], within: IAutoMovieFrameReference = TRIAL_WORLD): number => {
  const block: IAutoMovieRig = createBlockRig({ id: "land", half: HALF, mass: null, sites: [] });
  const land: IAutoMovieRig = { ...block, links: [{ ...block.links[0]!, solids: [strip("flat", 5, 0), strip("hill", 0, 0.1)] }] };
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "route", end: atMoment("end"),
    bodies: [
      placeBody("land", land, {}, true),
      placeBody("cart", createBlockRig({ id: "cart", half: HALF, mass: 2, sites: [] }), { place: { position: { x, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 4),
      {
        type: "path", id: "rolls", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
        course: { type: "route", frame: onBody("cart"), in: within, pieces: [{ kind: "straight", length: 10 }], onto, attitude: { type: "free" } },
      },
    ],
  };
  return withTimed(staging, ({ ways }) => {
    const [from, to] = [0, 4].map((second) => {
      const place: Float64Array = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(ways[0]!.place, second, second === 0 ? "right" : "left", place);
      return place[1]!;
    });
    return to! - from!;
  });
};

describe("A route that follows a body in height", (): void => {
  test("rises with the ground that lies under it", (): void => {
    near(riseOf(0, ["land"]), 1, 1e-9, "the rise on the hill");
    near(riseOf(5, ["land"]), 0, 1e-9, "the rise beside it");
  });

  test("keeps its own rise where it names no body with a ground, or lies in another frame", (): void => {
    near(riseOf(0, ["cart"]), 0, 1e-9, "the rise without a ground");
    near(riseOf(0, ["land"], onBody("land")), 0, 1e-9, "the rise in the frame of the land");
  });

  test("goes from the land onto a rope, and tells of a body that gives no height", (): void => {
    const hold: number = Math.sqrt(16 - 0.2 * 0.2);
    const block: IAutoMovieRig = createBlockRig({ id: "land", half: HALF, mass: null, sites: [] });
    const land: IAutoMovieRig = { ...block, links: [{ ...block.links[0]!, solids: [strip("bank", 0, 0, -hold)] }] };
    const { rise, told } = layFirstWay(stageRopeBridge({
      depth: 0.2, from: -5, to: 0, onto: ["land", "stone", "bridge"],
      bodies: [placeBody("land", land, {}, true), placeBody("stone", block, {}, true)],
    }));
    near(rise, -0.2, 1e-5, "the rise from the bank to the middle");
    assert.deepEqual(told.map(({ kind, value }) => [kind, value]), [["missing", "stone"], ["undecided", "bridge"]]);
  });

  test("tells how far a rope that resists bending can hang from its heights", (): void => {
    // On the point beside a hold the cart turns the rope by 0.15 and pulls it with 6500 N. So the bend k holds
    // 0.011 k J there, and the root of 8 m / 6500 N * 0.011 k J / 2 is 0.0027 √k m. Halfway to the hold half of the
    // weight pulls, which gives 0.0038 √k m. That is 0.0019 m and 0.038 m beside a tolerance of 0.005 m.
    for (const [bend, strays] of [[0.25, 0], [100, 1]] as const) {
      const { rise, told } = layFirstWay(stageRopeBridge({ depth: 0.2, from: ropeSpot(0.2, 1).z, to: 0, cord: { bend } }));
      near(rise, -0.2 - ropeSpot(0.2, 1).y, 1e-5, `the rise beside a bend of ${bend}`);
      assert.equal(told.filter(({ kind, value }) => kind === "undecided" && typeof value === "number").length, strays);
    }
  });

  test("keeps the heights of a rope under a cart on which matter lies that weighs nothing", (): void => {
    const crossing = stageRopeBridge({ depth: 0.2, from: -3, to: 0 });
    const bare = layFirstWay(crossing);
    const covered = layFirstWay({
      ...crossing,
      bodies: crossing.bodies.map((body) => (body.id !== "cart" ? body : {
        ...body,
        layers: [{
          id: "snow", on: "cartBody", repose: 35, patches: [{ depth: 0.01 }],
          material: { id: "snow", name: null, baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null }, metallic: 0, roughness: 1, emissive: null, opacity: 1, baseColorTexture: null },
        }],
      })),
    });
    assert.ok(bare.way.course.heights !== null, "the rope gives heights");
    assert.deepEqual(covered.way.laid, bare.way.laid);
    assert.deepEqual(covered.told, bare.told);
  });

  describe("takes no height from a rope whose rest does not follow from the load of the way alone", (): void => {
    const during = spanOf(atMoment("begin"), atMoment("end"));
    const guest = placeBody("guest", createBlockRig({ id: "guest", half: HALF, mass: 5, sites: [] }));
    const over = (props: Partial<Parameters<typeof stageRopeBridge>[0]> = {}): IAutoMovieStaging =>
      stageRopeBridge({ depth: 0.2, from: -3, to: 0, ...props });
    const grain = (mass: number): NonNullable<IAutoMovieRig["links"][number]["mass"]> => {
      const nothing = { x: 0, y: 0, z: 0 };
      return { mass, centre: nothing, moments: nothing, products: nothing };
    };
    /** The way keeps its own rise, and one finding names the bridge and this cause alone. */
    const refuses = ({ way, rise, told }: ReturnType<typeof layFirstWay>, cause: string): void => {
      assert.equal(way.course.heights, null);
      near(rise, 0, 1e-12, "the rise");
      assert.deepEqual(told.map(({ kind, value }) => [kind, value]), [["uncalculated", "bridge"]]);
      assert.ok(told[0]!.reason.includes(cause), told[0]!.reason);
    };
    const cases: readonly (readonly [name: string, cause: string, staging: IAutoMovieStaging])[] = [
      ["a rope that parts", "keep a new shape or part", over({ cord: { breaks: 0.1 } })],
      ["a rope that keeps a new shape", "keep a new shape or part", over({ cord: { yields: 0.1 } })],
      ["a ring", "is a ring", over({ cord: { closed: true } })],
      ["a rope over a guide", "runs over guides", over({
        cord: { guides: [{ link: "posts", center: { x: 0, y: -0.5, z: 0 }, radius: 0.2, axis: { x: 1, y: 0, z: 0 }, side: null }] },
      })],
      ["holds that can move", "root is not fixed", over({ free: true })],
      ["a second rope", "more than one loose part", over({
        beside: [{
          type: "cord", id: "rail", material: "rope", closed: false, radius: 0.01, density: 0.1, stretch: null, bend: 0, twist: 0,
          rest: Float64Array.of(1, 0, 0, 1, 0, 1), fixed: [{ link: "posts", points: Uint32Array.of(0) }],
        }],
      })],
      ["a rope that ends free", "1 held points", over({ cord: { fixed: [{ link: "posts", points: Uint32Array.of(0) }] } })],
      ["gravity with a part aside", "Gravity does not act straight down", { ...over(), gravity: { x: 1, y: -9.8, z: 0 } }],
      ["a cart that can be filled on the way", "changes with what fills it", over({
        cart: (rig) => ({
          ...rig,
          links: rig.links.map((link) => ({
            ...link,
            contents: [{ share: 0, channels: [{ id: "filling", factor: 1 }], rows: [{ share: 0, mass: grain(0) }, { share: 1, mass: grain(4) }] }],
          })),
          channels: [{ id: "filling", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
        }),
      })],
      ["a load that the cart takes up", 'The relation "boards"', over({
        bodies: [guest], statements: [meetAt("boards", during, onBody("cart"), onBody("guest"))],
      })],
      ["another body on the rope", 'The path "follows"', over({
        bodies: [guest],
        statements: [{
          type: "path", id: "follows", during, pace: { type: "eased" },
          course: {
            type: "points", frame: onBody("guest"), in: onBody("bridge"),
            points: [{ place: { x: 0, y: 0, z: -1 } }, { place: { x: 0, y: 0, z: 1 } }], attitude: { type: "free" },
          },
        }],
      })],
      ["a push on the cart", 'The influence "gust"', over({
        statements: [{
          type: "influence", id: "gust", when: during,
          law: { type: "force", at: onBody("cart"), in: TRIAL_WORLD, force: { x: 0, y: -50, z: 0 } },
        }],
      })],
    ];
    test.each(cases)("%s", (_name, cause, staging): void => refuses(layFirstWay(staging), cause));

    test("a rope that an earlier motion has left in its own state", (): void => {
      const crossing: IAutoMovieStaging = over();
      const { staging, way } = layFirstWay(crossing);
      assert.ok(way.course.heights !== null, "the rope gives heights where nothing went before");
      const state: IAutoMovieStagedState = {
        relations: [],
        bodies: [{
          id: "bridge", rig: staging.bodies.find(({ id }) => id === "bridge")!.rig, held: null,
          sample: {
            type: "present", frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1), velocities: new Float64Array(6),
            values: new Float64Array(0), rates: new Float64Array(0),
            loose: [new Float32Array(27)], looseSpeeds: [new Float32Array(27)], cells: [null],
          },
        }],
      };
      const goesOn: IAutoMovieStaging = {
        ...crossing, bodies: crossing.bodies.map(({ start, ...body }) => (body.id === "bridge" ? body : { ...body, start })),
      };
      refuses(layFirstWay(goesOn, state), "An earlier motion left its cord");
    });
  });
});
