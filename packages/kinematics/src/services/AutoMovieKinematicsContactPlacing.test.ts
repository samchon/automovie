import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { contactNeighbours } from "../internal/contact-placing/contactNeighbours";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { SIX_LEGGED_RIG } from "../internal/test/SIX_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { AutoMovieKinematicsContactPlacing } from "./AutoMovieKinematicsContactPlacing";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsReach } from "./AutoMovieKinematicsReach";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";

describe("Places of contacts that rest", (): void => {
  const speed: number = 3;
  // At either end of a stance the hip is half a stride from the hoof.
  // Its joint is 0.5 m below the root and the two links reach 1.1 m.
  const height: number = 0.5 + Math.sqrt(1.1 ** 2 - (speed * 0.3 / 2) ** 2);
  /** Three passes of 0.7 seconds, each contact 0.3 seconds long, along a direction in the plane. */
  const places = (x: number, z: number, turn: IAutoMovieRigidTransform["rotation"]): readonly (readonly [statement: IAutoMovieResolvedStatement, place: AutoMovieKinematicsContactPlacing.IPlace, middle: number])[] => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...HORSE_TROTS_STAGING,
      statements: HORSE_TROTS_STAGING.statements.flatMap((statement): readonly IAutoMovieStagingStatement[] =>
        statement.type === "cycle" ? [{ ...statement, until: { type: "passes", count: 3 } }] : statement.type === "instant" ? [statement] : []),
    }));
    const seconds = Float64Array.from(staging.moments, (moment, index) => {
      if (index === 0) return 0;
      const name: string = moment.statement?.path.at(-1) ?? "";
      const later: number = name.startsWith("fore-right") || name.startsWith("hind-left") ? 0.35 : 0;
      return moment.second ?? 0.7 * (moment.statement?.passes[0] ?? 3) + later + (name.endsWith("-up") ? 0.3 : 0);
    });
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    const end: number = schedule.phases.at(-1)?.interval.end ?? 0;
    const pieces: IAutoMovieResolvedPieces = {
      body: 1, interval: { start: 0, end }, holder: -1, coordinates: (staging.bodies[1]?.rig.coordinates ?? []).map(() => null),
      still: Float64Array.from(staging.bodies[1]?.rig.coordinates ?? [], (one) => one.rest),
      place: { kind: "place", width: 3, times: Float64Array.of(0, end), coefficients: Float64Array.of(0, speed * x, 0, 0, height, 0, 0, 0, 0, speed * z, 0, 0) },
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, end), coefficients: Float64Array.from([turn.x, turn.y, turn.z, turn.w].flatMap((value) => [value, 0, 0, 0])) },
    };
    return acceptStaged(AutoMovieKinematicsContactPlacing.place({ staging, schedule, pieces: [pieces] })).flatMap((place) => {
      const statement = staging.statements[place.statement];
      return statement ? [[statement, place, ((seconds[statement.from] ?? 0) + (seconds[statement.to] ?? 0)) / 2] as const] : [];
    });
  };

  test("each end stands under its rest place in the middle of its contact", (): void => {
    const found = places(0, 1, { x: 0, y: 0, z: 0, w: 1 });
    assert.equal(found.length, 12);
    for (const [statement, place, middle] of found) {
      const name: string = statement.address.path.at(-1) ?? "";
      const fore: boolean = name.startsWith("fore");
      const side: number = name.includes("left") ? 0.2 : -0.2;
      assert.ok(Math.abs((place.values[0] ?? 0) - side) < 1e-6);
      assert.ok(Math.abs((place.values[2] ?? 0) - (speed * middle + (fore ? 1.3 : -0.3))) < 1e-6);
    }
  });

  test("another direction of travel turns the places with it", (): void => {
    const half: number = Math.sqrt(0.5);
    const [ahead, aside] = [places(0, 1, { x: 0, y: 0, z: 0, w: 1 }), places(1, 0, { x: 0, y: half, z: 0, w: half })];
    ahead.forEach(([, place], index) => {
      assert.ok(Math.abs((aside[index]?.[1].values[0] ?? 0) - (place.values[2] ?? 0)) < 1e-6);
      assert.ok(Math.abs((aside[index]?.[1].values[2] ?? 0) + (place.values[0] ?? 0)) < 1e-6);
    });
  });
});

describe("Places of a body with six equal chains", (): void => {
  type Hold = NonNullable<IAutoMovieStagingRelation["hold"]>;
  type Root = (second: number) => IAutoMovieRigidTransform;
  const STILL: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const WORLD: IAutoMovieResolvedFrameFixed = { type: "fixed", body: -1, link: -1, site: -1, transform: STILL };
  const REST: Hold = { x: { type: "rested" }, z: { type: "rested" }, turnY: { type: "rested" }, turnX: { type: "open" }, turnZ: { type: "open" } };
  const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: SIX_LEGGED_RIG }));
  const turn = (degrees: number): IAutoMovieRigidTransform["rotation"] => ({ x: 0, y: Math.sin((degrees * Math.PI) / 360), z: 0, w: Math.cos((degrees * Math.PI) / 360) });
  const tip = (end: number, body: number = 0): IAutoMovieResolvedFrameFixed => ({
    type: "fixed", body, link: rig.links.findIndex(({ id }) => id === `lower-${end}`), site: end, transform: { position: { x: 0, y: 0, z: 0.6 }, rotation: turn(0) },
  });
  const near = (value: number | undefined, expected: number, within: number): void =>
    assert.ok(value !== undefined && Math.abs(value - expected) <= within, `${value} is not ${expected} within ${within}`);

  /** Curves of a root that meet its places at every twentieth of a second and are even between them. */
  const move = (body: number, root: Root, end: number, coordinates: number): IAutoMovieResolvedPieces => {
    const count: number = Math.round(20 * end);
    const times: Float64Array = Float64Array.from({ length: count + 1 }, (_, index) => index / 20);
    const write = (read: (at: IAutoMovieRigidTransform) => readonly number[]): Float64Array => Float64Array.from(Array.from({ length: count }, (_, index) => {
      const [from, to] = [read(root(index / 20)), read(root((index + 1) / 20))];
      return from.flatMap((value, c) => [value, 20 * ((to[c] ?? 0) - value), 0, 0]);
    }).flat());
    return {
      body, interval: { start: 0, end }, holder: -1, coordinates: Array.from({ length: coordinates }, () => null), still: new Float64Array(coordinates),
      place: { kind: "place", width: 3, times, coefficients: write(({ position: { x, y, z } }) => [x, y, z]) },
      attitude: { kind: "attitude", width: 4, times, coefficients: write(({ rotation: { x, y, z, w } }) => [x, y, z, w]) },
    };
  };
  interface IAsk {
    readonly relations: relateBodies.IProps["relations"];
    readonly end: number;
    readonly root?: Root;
    readonly start?: IAutoMovieRigidTransform;
    readonly hold?: Hold;
    /** What some of the relations hold instead, by their number. */
    readonly holds?: Readonly<Record<number, Hold>>;
    readonly declared?: IAutoMovieRig;
    readonly ground?: Root;
    readonly floor?: IAutoMovieRig;
    readonly requested?: number;
  }
  const ask = ({ relations, end, root, start, hold = REST, holds = {}, declared = SIX_LEGGED_RIG, ground, floor = GROUND_RIG, requested }: IAsk): ReturnType<typeof AutoMovieKinematicsContactPlacing.place> => {
    const { staging, schedule } = relateBodies({ bodies: [{ rig: declared }, { rig: floor, fixed: true }], relations, end });
    const props: AutoMovieKinematicsContactPlacing.IProps = {
      schedule,
      staging: {
        ...staging,
        bodies: staging.bodies.map((body, index) => ({
          ...body,
          start: index === 1 || start
            ? {
              in: WORLD, place: (index === 0 && start) || STILL, velocity: null,
              values: Float64Array.from(body.rig.coordinates, (one) => one.rest), rates: new Float64Array(body.rig.coordinates.length),
            }
            : null,
        })),
        statements: staging.statements.map((one, index) => ({ ...one, statement: { ...one.statement, hold: holds[index] ?? hold } as typeof one.statement })),
      },
      pieces: [...(root ? [move(0, root, end, staging.bodies[0]!.rig.coordinates.length)] : []), ...(ground ? [move(1, ground, end, 0)] : [])],
    };
    return AutoMovieKinematicsContactPlacing.place(requested === undefined ? props : {
      ...props, relations: contactNeighbours(props)(new Set([requested])),
    });
  };
  const only = (answer: ReturnType<typeof AutoMovieKinematicsContactPlacing.place>): AutoMovieKinematicsContactPlacing.IPlace => acceptStaged(answer)[0] ?? assert.fail();
  const kind = (answer: ReturnType<typeof AutoMovieKinematicsContactPlacing.place>): string | undefined => (answer.success ? undefined : answer.errors[0]?.kind);
  const ahead = (speed: number, height: number = 0.4): Root => (second) => ({ position: { x: speed * second, y: height, z: 0 }, rotation: turn(0) });
  const ground: IAutoMovieResolvedFrameFixed = { type: "fixed", body: 1, link: 0, site: 0, transform: STILL };

  // Where a chain ends that keeps its rest values, by the lengths and angles of its two links.
  const radians = (degrees: number): number => (degrees * Math.PI) / 180;
  const stand: number = 0.6 * Math.sin(radians(50)) - 0.5 * Math.sin(radians(20));
  const out: number = 0.4 + 0.5 * Math.cos(radians(20)) + 0.6 * Math.cos(radians(50));

  test("each stated rest instant places its own axis even without a chain", () => {
    const hub: IAutoMovieResolvedFrameFixed = { type: "fixed", body: 0, link: 0, site: -1, transform: STILL };
    const at = (id: string) => ({ type: "rested" as const, at: { type: "instant" as const, id } });
    const result = ask({
      relations: [{ id: "two", a: WORLD, b: hub, from: 0, to: 2, leadSeconds: [0.25, 1.75] }],
      end: 2, root: (second) => ({ ...STILL, position: { x: second, y: 0, z: -second } }),
      hold: { x: at("first"), z: at("last") },
    });
    const place = only(result);
    assert.equal(place.at, 0.25);
    near(place.values[0], 0.25, 1e-9);
    near(place.values[2], -1.75, 1e-9);
  });

  test("a body that begins on its ground stays where it stands, also under the next statement", (): void => {
    const contact = { a: ground, b: tip(0) };
    const places = acceptStaged(ask({
      relations: [{ id: "second", ...contact, from: 1, to: 2 }, { id: "first", ...contact, from: 0, to: 1 }], end: 2,
      root: ahead(0.2, stand), start: { position: { x: 0, y: stand, z: 0 }, rotation: turn(0) },
    }));
    assert.deepEqual(places.map(({ statement }) => statement), [0, 1]);
    for (const place of places) {
      near(place.values[0], 0, 1e-9);
      near(place.values[2], out, 1e-9);
      assert.deepEqual([place.at, place.moved, place.by], [0, 0, null]);
    }
  });

  test("a contact on a frame that a rule makes goes on under the next statement of the same rule alone", (): void => {
    const raised = (y: number): IAutoMovieResolvedFrame => {
      const by = { position: { x: 0, y, z: 0 }, rotation: turn(0) };
      return {
        type: "derived", rule: { type: "offset", from: { type: "world" }, by }, of: [{ ...WORLD }],
        bodies: new Int32Array(0), statements: new Int32Array(0), moment: -1,
      };
    };
    const placesOn = (first: IAutoMovieResolvedFrame, second: IAutoMovieResolvedFrame): readonly (number | undefined)[] => acceptStaged(ask({
      relations: [{ id: "first", a: first, b: tip(0), from: 0, to: 1 }, { id: "second", a: second, b: tip(0), from: 1, to: 2 }],
      end: 2, root: ahead(0.2),
    })).map(({ values }) => values[0]);
    const [first, second] = placesOn(raised(0), raised(0));
    near(second, first!, 1e-9);
    const [before, after] = placesOn(raised(0), raised(0.01));
    near(after! - before!, 0.2, 1e-6);
  });

  test("a turn that rests alone follows the carrier in the middle", (): void => {
    const hold: Hold = { turnY: { type: "rested" }, turnX: { type: "open" }, turnZ: { type: "open" } };
    for (const end of [0, 1, 4]) {
      const root: Root = (second) => ({ position: { x: 0, y: 0.4, z: 0 }, rotation: turn(30 * second) });
      const place = only(ask({ relations: [{ id: "turning", a: WORLD, b: tip(end), from: 1, to: 2 }], end: 3, root, hold }));
      const expected: number = 45 + 60 * end;
      near(place.values[4], expected > 180 ? expected - 360 : expected, 1e-3);
      // The same relation with the end as its first frame states the turn of the ground.
      const turned = only(ask({ relations: [{ id: "turning", a: tip(end), b: WORLD, from: 1, to: 2 }], end: 3, root, hold }));
      near(turned.values[4], -(place.values[4] ?? 0), 1e-9);
    }
  });

  const warned = (answer: ReturnType<typeof AutoMovieKinematicsContactPlacing.place>): readonly string[] => (answer.warnings ?? []).map((one) => one.kind);

  test("a frame without a rest place keeps its present place, and what is missing is told", (): void => {
    const still: Root = ahead(0);
    const hub: IAutoMovieResolvedFrameFixed = { type: "fixed", body: 0, link: 0, site: -1, transform: STILL };
    const kept = ask({ relations: [{ id: "one", a: WORLD, b: hub }], end: 1, root: still });
    assert.deepEqual(warned(kept), ["missing"]);
    near(only(kept).values[0], 0, 1e-9);
    const never = ask({
      relations: [{ id: "one", a: WORLD, b: tip(0) }], end: 1, root: still, hold: { ...REST, x: { type: "rested", at: { type: "instant", id: "then" } } },
    });
    assert.deepEqual(warned(never), ["missing"]);
    near(only(never).values[2], 0.9, 1e-9);
    const lost = ask({ relations: [{ id: "one", a: WORLD, b: tip(0) }], end: 1 });
    assert.equal(kind(lost), "missing");
    assert.deepEqual(lost.value?.map(({ values }) => values[0]), [0]);
  });

  test("two ends that rest meet at the first one, however far both rest places are", (): void => {
    const place = only(ask({ relations: [{ id: "one", a: tip(1), b: tip(0), from: 0.5, to: 1 }], end: 1, root: ahead(0) }));
    near(place.values[0], 0, 1e-9);
    near(place.values[2], 0, 1e-9);
  });

  test("a hollow outline keeps an end on one of its parts, by the least way", (): void => {
    // A corner is cut out where the end would rest at x = 0 and z = 0.9.
    const outline = [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: 0.2, z: 1 }, { x: 0.2, z: 0.2 }, { x: -1, z: 0.2 }];
    const hollow: IAutoMovieRig = { ...GROUND_RIG, sites: GROUND_RIG.sites!.map((site) => ({ ...site, surface: { type: "patch", outline } })) };
    const place = only(ask({ relations: [{ id: "one", a: ground, b: tip(0), from: 0.5, to: 1 }], end: 1, root: ahead(0), floor: hollow }));
    near(place.values[0], 0.2, 1e-9);
    near(place.values[2], 0.9, 1e-9);
    near(place.moved, 0.2, 1e-9);
  });

  // Six soles, 0.1 wide and 0.2 long, of which the first three want one place.
  const soles: IAutoMovieRig = {
    ...SIX_LEGGED_RIG,
    symmetries: [],
    sites: (SIX_LEGGED_RIG.sites ?? []).map((site) => ({
      ...site, surface: { type: "patch", outline: [{ x: -0.05, z: -0.1 }, { x: 0.05, z: -0.1 }, { x: 0.05, z: 0.1 }, { x: -0.05, z: 0.1 }] },
    })),
    ends: (SIX_LEGGED_RIG.ends ?? []).map((end, index) => (index < 3 ? { ...end, rest: SIX_LEGGED_RIG.ends![0]!.rest } : end)),
  };

  test.each([0, 90])("a sole at %i degrees clears the outer edge and a hole between its corners", (heading) => {
    const standOn = (edge: number, hole: boolean) => {
      const floor: IAutoMovieRig = {
        ...GROUND_RIG,
        links: [{ ...GROUND_RIG.links[0]!, solids: [{
          kind: "terrain", id: "terrain", material: "earth",
          ground: {
            kind: "ground", spaceId: "outside", surfaceId: "earth", key: "earth",
            rule: { kind: "constant", value: 0 },
            boundary: [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: edge }, { x: -2, z: edge }],
            holes: hole ? [[
              { x: 0.01, z: 0.855 }, { x: 0.01, z: 0.945 }, { x: 0.03, z: 0.945 }, { x: 0.03, z: 0.855 },
            ]] : [],
          },
        }] }],
        sites: [{ ...GROUND_RIG.sites![0]!, surface: { type: "solid", solid: "terrain" } }],
      };
      return only(ask({
        relations: [{ id: "plant", a: ground, b: tip(0), from: 0.5, to: 1 }],
        declared: soles, end: 1, root: ahead(0), floor,
        hold: { ...REST, turnY: { type: "held", value: heading } },
      }));
    };
    const beside = standOn(2, true);
    const shift = heading === 0 ? 0.04 : 0.09;
    near(beside.values[0], -shift, 1e-9);
    near(beside.values[2], 0.9, 1e-9);
    near(beside.moved, shift, 1e-9);
    const rim = standOn(0.93, false);
    near(rim.values[0], 0, 1e-9);
    near(rim.values[2], heading === 0 ? 0.83 : 0.88, 1e-9);
  });

  test("a step retains a continuing chain and its occupied neighbour across the join, but not a later visit", () => {
    const input = {
      declared: soles, end: 4, root: ahead(0),
      relations: [
        { id: "second", a: ground, b: tip(0), from: 1, to: 2 },
        { id: "first", a: ground, b: tip(0), from: 0.5, to: 1 },
        { id: "beside", a: ground, b: tip(1), from: 1.5, to: 2 },
        { id: "later", a: ground, b: tip(1), from: 3, to: 4 },
      ],
    };
    const all = acceptStaged(ask(input));
    assert.equal(all.length, 4);
    assert.equal(all[0]!.at, all[1]!.at);
    near(all[2]!.moved, 0.1, 1e-9);
    for (const requested of [0, 1, 2])
      assert.deepEqual(acceptStaged(ask({ ...input, requested })), all.slice(0, 3));
    const laterOnly = acceptStaged(ask({ ...input, requested: 3 }));
    assert.deepEqual(laterOnly, all.slice(3));
    // Edit and restore parity against fresh placement.
    const edited = acceptStaged(ask({
      ...input,
      relations: input.relations.map((r, i) => (i === 3 ? { ...r, from: 2.5, to: 3.5 } : r)),
      requested: 3,
    }));
    const restored = acceptStaged(ask({ ...input, requested: 3 }));
    assert.notDeepEqual(edited, laterOnly);
    assert.deepEqual(restored, laterOnly);
  });
  test("waits for the reach of chains: of two ends that want one place the first statement keeps it, whichever begins first", (): void => {
    for (const [begins, ends] of [[[0, 0.5], [1, 2]], [[0.5, 0], [2, 1]]] as const) {
      const places = acceptStaged(ask({
        declared: soles, end: 2, root: ahead(0),
        relations: [0, 1].map((index) => ({ id: `one-${index}`, a: ground, b: tip(index), from: begins[index]!, to: ends[index]! })),
      }));
      assert.deepEqual([places[0]?.moved, places[0]?.by], [0, null]);
      near(places[1]?.moved, 0.1, 1e-9);
      near(Math.abs(places[1]?.values[0] ?? 0), 0.1, 1e-9);
      near(places[1]?.values[2], 0.9, 1e-9);
      assert.deepEqual(places[1]?.by, { type: "statement", statement: { path: ["one-0"], passes: [] } });
    }
  });

  test("waits for the reach of chains: ends that share no time, or that only follow each other, take one place", (): void => {
    // The common place must lie within 1.1 m of all three bearings.
    const shared: IAutoMovieRig = {
      ...soles,
      ends: soles.ends!.map((end) => ({
        ...end,
        rest: { ...end.rest, position: { x: 0, y: -0.6, z: 0.6 } },
      })),
    };
    const places = acceptStaged(ask({
      declared: shared, end: 3, root: ahead(0, 0.6),
      relations: [0, 1, 2].map((index) => ({ id: `one-${index}`, a: ground, b: tip(index), from: index, to: index + 1 })),
    }));
    assert.deepEqual(places.map(({ moved }) => moved), [0, 0, 0]);
    for (const place of places) near(place.values[2], 0.6, 1e-9);
  });

  test("waits for the reach of chains: a stated place is kept also by a later statement, and one above the ground takes none", (): void => {
    const held = (y: number): AutoMovieKinematicsContactPlacing.IPlace => only(ask({
      declared: soles, end: 1, root: ahead(0),
      relations: [0, 1].map((index) => ({ id: `one-${index}`, a: ground, b: tip(index), from: 0.5, to: 1 })),
      holds: { 1: { x: { type: "held", value: 0.02 }, y: { type: "held", value: y }, z: { type: "held", value: 0.9 } } },
    }));
    const place = held(0);
    near(place.values[0], -0.08, 1e-9);
    near(place.moved, 0.08, 1e-9);
    assert.equal(held(0.3).moved, 0);
  });

  test("waits for the reach of chains: a ground without room for both lets them stand on each other and tells it", (): void => {
    const small: IAutoMovieRig = {
      ...GROUND_RIG,
      sites: GROUND_RIG.sites!.map((site) => ({
        ...site, surface: { type: "patch", outline: [{ x: -0.04, z: 0.86 }, { x: 0.04, z: 0.86 }, { x: 0.04, z: 0.94 }, { x: -0.04, z: 0.94 }] },
      })),
    };
    const answer = ask({
      declared: soles, end: 1, root: ahead(0), floor: small,
      relations: [0, 1].map((index) => ({ id: `one-${index}`, a: ground, b: tip(index), from: 0.5, to: 1 })),
    });
    assert.equal(kind(answer), "conflict");
    assert.equal(answer.value?.length, 2);
  });

  test("waits for the reach of chains: six ends on a circle stand at the angles of their middles", (): void => {
    const root: Root = (second) => ({
      position: { x: 2 * Math.cos(radians(30 * second)), y: 0.4, z: -2 * Math.sin(radians(30 * second)) }, rotation: turn(30 * second),
    });
    const relations = Array.from({ length: 12 }, (_, index) => ({ id: `step-${index}`, a: ground, b: tip(index % 6), from: 0.5 * index + 0.25, to: 0.5 * index + 0.35 }));
    const deck: Root = (second) => ({ position: { x: 3 * second, y: 0, z: 1 }, rotation: turn(10) });
    const carried: Root = (second) => {
      const [under, own] = [deck(second), root(second)];
      const [sine, cosine] = [Math.sin(radians(10)), Math.cos(radians(10))];
      const { x, y, z } = own.position;
      return { position: { x: under.position.x + cosine * x + sine * z, y, z: under.position.z - sine * x + cosine * z }, rotation: turn(10 + 30 * second) };
    };
    const [still, moving] = [acceptStaged(ask({ relations, end: 6, root })), acceptStaged(ask({ relations, end: 6, root: carried, ground: deck }))];
    assert.equal(still.length, 12);
    still.forEach((place, index) => {
      const [angle, side] = [radians(30 * (0.5 * index + 0.3)), radians(60 * index)];
      const [x, z] = [2 + 0.9 * Math.sin(side), 0.9 * Math.cos(side)];
      near(place.values[0], Math.cos(angle) * x + Math.sin(angle) * z, 1e-6);
      near(place.values[2], Math.cos(angle) * z - Math.sin(angle) * x, 1e-6);
      assert.equal(place.by, null);
      for (const direction of [0, 2, 4]) near(moving[index]?.values[direction], place.values[direction]!, 1e-6);
    });
  });

  test("waits for the reach of chains: a carrier is refused above the speed that both ends of a contact allow", (): void => {
    const bound = acceptStaged(AutoMovieKinematicsReach.bound({
      rig, from: { link: 0, transform: { position: { x: 0, y: 0, z: 0.4 }, rotation: turn(0) } }, to: { link: tip(0).link, transform: tip(0).transform },
      free: rig.ends[0]?.coordinates ?? null, values: Float64Array.from(rig.coordinates, (one) => one.rest),
    }));
    // One place serves both ends if it is as far to the side of the way as the least reach asks.
    const beside: number = Math.max(0.4, bound.least);
    const greatest: number = 2 * Math.sqrt(bound.most ** 2 - beside ** 2);
    const step = (speed: number): ReturnType<typeof AutoMovieKinematicsContactPlacing.place> =>
      ask({ relations: [{ id: "step", a: WORLD, b: tip(0), from: 1, to: 2 }], end: 3, root: ahead(speed) });
    assert.equal(step(0.999 * greatest).success, true);
    const refused = step(1.01 * greatest);
    assert.ok(!refused.success);
    assert.equal(kind(refused), "missed");
    near(Number(refused.errors[0]!.value), Math.hypot(0.505 * greatest, beside) - bound.most, 1e-6);
  });

  /** A cart with an arm of 3 m and 2 m in its plane, and a gripper whose tip lies 0.3 m ahead of its hinge and 0.4 m below. */
  const crane = (size: number): IAutoMovieRig => {
    const hinge = (id: string, parent: string, child: string, y: number) => ({
      id, parent, child, frame: { position: { x: 0, y: y * size, z: 0 }, rotation: turn(0) },
      motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
    });
    return {
      type: "rig", id: "crane", materials: [],
      links: ["cart", "boom", "stick", "gripper"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [hinge("boom", "cart", "boom", 0), hinge("stick", "boom", "stick", -3), hinge("gripper", "stick", "gripper", -2)],
      sites: [{ id: "tip", surface: { type: "point" }, on: { type: "link", id: "gripper", frame: { position: { x: 0.3 * size, y: -0.4 * size, z: 0 }, rotation: turn(0) } } }],
      ends: [{ id: "arm", from: "cart", site: "tip", rest: { position: { x: 0, y: -4 * size, z: 0 }, rotation: turn(0) } }],
    };
  };

  test("an end that is held in its turn reaches only as far as the hinge before it", (): void => {
    const level = { type: "held", value: 0 } as const;
    for (const size of [1, 0.25]) {
      const { links } = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: crane(size) }));
      const gripper: IAutoMovieResolvedFrameFixed = {
        type: "fixed", body: 0, link: links.findIndex(({ id }) => id === "gripper"), site: 0, transform: { position: { x: 0.3 * size, y: -0.4 * size, z: 0 }, rotation: turn(0) },
      };
      // The cart passes 3.3 m to either side of the middle of the contact, 4 m above the ground.
      const root: Root = (second) => ({ position: { x: 6.6 * size * (second - 1.5), y: 4 * size, z: 0 }, rotation: turn(0) });
      const place = (hold: Hold): AutoMovieKinematicsContactPlacing.IPlace =>
        only(ask({ relations: [{ id: "grips", a: ground, b: gripper, from: 1, to: 2 }], end: 3, root, hold: { x: { type: "rested" }, ...hold }, declared: crane(size) }));

      // With its turn open the gripper stretches out as well, so the middle serves both ends.
      const free = place({ turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } });
      near(free.values[0], 0, 1e-9 * size);
      assert.equal(free.moved, 0);
      // Level, its hinge stays 0.3 m behind the tip and 0.4 m above it, and only 5 m reach to that.
      const held = place({ turnX: level, turnY: level, turnZ: level });
      const ahead: number = (3.3 + 0.3 - Math.sqrt((3 + 2) ** 2 - (4 - 0.4) ** 2)) * size;
      near(held.values[0], ahead, 1e-9 * size);
      near(held.moved, ahead, 1e-9 * size);
    }
  });

  test("waits for the reach of chains: an end beyond the border comes back square to it", (): void => {
    const root: Root = () => ({ position: { x: 0, y: 0.5, z: 49.2 }, rotation: turn(0) });
    const place = only(ask({ relations: [{ id: "edge", a: ground, b: tip(0), from: 0.5, to: 1 }], end: 1, root }));
    near(place.values[0], 0, 1e-9);
    near(place.values[2], 50, 1e-9);
    near(place.moved, 0.1, 1e-9);
    assert.deepEqual(place.by, { type: "limit", body: "ground", part: "top", field: "surface", limit: { value: 0, unit: "m" } });
  });

  test("waits for the reach of chains: a hanging flag does not invoke gravity plumb placement", (): void => {
    const lean: IAutoMovieRigidTransform["rotation"] = { x: Math.sin(radians(5)), y: 0, z: 0, w: Math.cos(radians(5)) };
    const root: Root = () => ({ position: { x: 0, y: 0.5, z: 0 }, rotation: lean });
    const hanging: IAutoMovieRig = { ...SIX_LEGGED_RIG, ends: (SIX_LEGGED_RIG.ends ?? []).map((end) => ({ ...end, hangs: true })) };
    const place = (declared: IAutoMovieRig): number | undefined =>
      only(ask({ relations: [{ id: "stand", a: WORLD, b: tip(0), from: 0.5, to: 1 }], end: 1, root, declared })).values[2];
    const expected = 0.9 * Math.cos(radians(10)) - 0.4 * Math.sin(radians(10));
    near(place(hanging), expected, 1e-9);
    near(place(SIX_LEGGED_RIG), expected, 1e-9);
  });
});
