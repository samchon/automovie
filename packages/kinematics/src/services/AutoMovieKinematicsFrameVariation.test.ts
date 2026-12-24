import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { movingTrack } from "../internal/test/movingTrack";
import { raiseBoom } from "../internal/test/raiseBoom";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsFrameVariation } from "./AutoMovieKinematicsFrameVariation";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";

describe("How much a frame can change", (): void => {
  const bound = (link: string, seen: string | null): AutoMovieKinematicsFrameVariation.IVariation => {
    const { staging, pieces } = raiseBoom(40);
    const frame = (id: string): IAutoMovieResolvedFrame => ({
      type: "fixed", body: 1, link: staging.bodies[1]?.rig.links.findIndex((one) => one.id === id) ?? -1, site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    return acceptStaged(AutoMovieKinematicsFrameVariation.bound({
      staging, pieces, interval: { start: 0.5, end: 1.5 }, frame: frame(link), in: seen === null ? null : frame(seen),
    }));
  };

  test("the bound of a speed holds and is not far above it", (): void => {
    const { place, axes } = bound("stick", null);
    // The stick's joint is 5 metres from the hinge that turns with 40 - (40 / 3) t degrees per second.
    const rate: number = ((40 - (40 / 3) * 0.5) * Math.PI) / 180;
    assert.ok((place[0] ?? 0) >= 5 * rate - 1e-9 && (place[0] ?? Infinity) < 5 * rate * 1.2);
    assert.ok((axes[0] ?? 0) >= rate - 1e-9);
  });

  test("what moves both frames together adds nothing", (): void => {
    const { place, axes } = bound("bucket", "stick");
    for (const value of [...place, ...axes]) assert.ok(value < 1e-9);
  });
});

describe("The bounds of one moving coordinate", (): void => {
  const curve = (kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[], end: number = 4): IAutoMovieStagedCurve => ({
    kind, width: rows.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, end), coefficients: Float64Array.from(rows.flat()),
  });
  /** Every rig once, with its root at rest at a distance from the origin and all coordinates at rest. */
  const stand = (rigs: readonly IAutoMovieRig[], distance: number): Pick<AutoMovieKinematicsFrameVariation.IProps, "staging" | "pieces"> => {
    const admitted: readonly IAutoMovieResolvedRig[] = rigs.map((rig) => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })));
    const staging: IAutoMovieResolvedStaging = {
      staging: EXCAVATOR_DIGS_STAGING, moments: [], durations: [], statements: [], choices: [], cycles: [],
      bodies: admitted.map((rig, index) => ({ id: `body-${index}`, rig, fixed: false, start: null, from: 0, to: 1 })),
    };
    const pieces: readonly IAutoMovieResolvedPieces[] = admitted.map((rig, body) => ({
      body, interval: { start: 0, end: 4 }, holder: -1,
      place: curve("place", [[distance + 3 * body, 0, 0, 0], [0, 0, 0, 0], [distance, 0, 0, 0]]),
      attitude: curve("attitude", [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]),
      still: Float64Array.from(rig.coordinates, (one) => one.rest),
      coordinates: rig.coordinates.map(() => null),
    }));
    return { staging, pieces };
  };
  const move = (pieces: readonly IAutoMovieResolvedPieces[], body: number, moving: number, row: readonly number[], end?: number): readonly IAutoMovieResolvedPieces[] =>
    pieces.map((one) => one.body === body ? { ...one, coordinates: one.coordinates.map((_, index) => index === moving ? curve("scalar", [row], end) : null) } : one);
  const fixed = (body: number, link: number, x: number = 0): IAutoMovieResolvedFrame => ({
    type: "fixed", body, link, site: -1, transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const near = (found: Float64Array, wanted: readonly number[]): void =>
    wanted.forEach((value, order) => assert.ok(Math.abs((found[order] ?? Number.NaN) - value) <= 1e-9 * Math.max(1, value), `${found} is not ${wanted}`));
  const interval = { start: 1, end: 2 };

  test("a steady turn or slide has its closed form on a machine, on two legs and on four", (): void => {
    for (const rig of [EXCAVATOR_RIG, TWO_LEGGED_RIG, FOUR_LEGGED_RIG]) {
      const { staging, pieces } = stand([rig], 0);
      staging.bodies[0]?.rig.coordinates.forEach(({ link, motion }, index) => {
        if (link < 0) return;
        const { place, axes } = acceptStaged(AutoMovieKinematicsFrameVariation.bound({
          staging, pieces: move(pieces, 0, index, [0, motion === "slide" ? 0.3 : 90, 0, 0]), interval,
          frame: fixed(0, link, 0.7), in: fixed(0, staging.bodies[0]?.rig.links[link]?.parent ?? -1),
        }));
        const w: number = Math.PI / 2;
        near(axes, motion === "slide" ? [0, 0, 0, 0] : [w, w * w, w * w * w, w * w * w * w]);
        near(place, motion === "slide" ? [0.3, 0, 0, 0] : [0.7 * w, 0.7 * w * w, 0.7 * w * w * w, 0.7 * w * w * w * w]);
      });
    }
  });

  test("a turning frame sees another body by their distance and not by that to the origin", (): void => {
    for (const distance of [0, 500]) {
      const { staging, pieces } = stand([TWO_LEGGED_RIG, FOUR_LEGGED_RIG], distance);
      const turn: number = staging.bodies[0]?.rig.coordinates.findIndex((one) => one.motion === "turn") ?? -1;
      const link: number = staging.bodies[0]?.rig.coordinates[turn]?.link ?? -1;
      const { place } = acceptStaged(AutoMovieKinematicsFrameVariation.bound({
        staging, pieces: move(pieces, 0, turn, [0, 90, 0, 0]), interval, frame: fixed(1, 0), in: fixed(0, link),
      }));
      // The roots are 3 metres apart, and no link of the first body reaches 1.5 metres from its root.
      assert.ok((place[0] ?? 0) >= 1.5 * (Math.PI / 2) && (place[0] ?? Infinity) <= 4.5 * (Math.PI / 2));
    }
  });

  /** A foot of 10 kg with a bar that turns about its origin and a block that slides 1 metre above it, both as heavy. */
  const pair: IAutoMovieRig = {
    type: "rig", id: "pair", location: { file: "pair.ts", line: 1, column: 1 }, sites: [],
    links: ["foot", "bar", "block"].map((id) => ({
      id, solids: [], mass: { mass: 10, centre: { x: id === "bar" ? 0.6 : 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } },
    })),
    joints: [
      {
        id: "hinge", parent: "foot", child: "bar", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
      },
      {
        id: "rail", parent: "foot", child: "block", frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
      },
    ],
  };
  const derived = (rule: IAutoMovieResolvedFrameDerived["rule"], of: readonly IAutoMovieResolvedFrame[], bodies: readonly number[] = []): IAutoMovieResolvedFrameDerived =>
    ({ type: "derived", rule, of, bodies: Int32Array.from(bodies), statements: new Int32Array(0), moment: rule.type === "held" ? 0 : -1 });
  /** Move one joint of the pair at a steady rate and bound a frame. */
  const ask = (
    joint: "hinge" | "rail", rate: number, frame: (link: (id: string) => number) => IAutoMovieResolvedFrame, seen?: string,
    relations: AutoMovieKinematicsFrameVariation.IProps["relations"] | null = [],
  ): IAutoMovieStagingResult<AutoMovieKinematicsFrameVariation.IVariation> => {
    const { staging, pieces } = stand([pair], 0);
    const rig: IAutoMovieResolvedRig = staging.bodies[0]!.rig;
    const link = (id: string): number => rig.links.findIndex((one) => one.id === id);
    return AutoMovieKinematicsFrameVariation.bound({
      staging, pieces: move(pieces, 0, rig.coordinates.findIndex((one) => one.of === joint), [0, rate, 0, 0]), interval,
      frame: frame(link), in: seen === undefined ? null : fixed(0, link(seen)), ...(relations === null ? {} : { relations }),
    });
  };

  test("a common mass moves by the share of what moves in it", (): void => {
    const mass = (): IAutoMovieResolvedFrame => derived({ type: "mass", bodies: ["body-0"] }, [], [0]);
    const slides = acceptStaged(ask("rail", 0.3, mass));
    near(slides.place, [0.1, 0, 0, 0]);
    near(slides.axes, [0, 0, 0, 0]);
    // The bar has its mass 0.6 metres from the hinge and is a third of all.
    const w: number = Math.PI / 2;
    near(acceptStaged(ask("hinge", 90, mass)).place, [0.2 * w, 0.2 * w * w, 0.2 * w * w * w, 0.2 * w * w * w * w]);
    // What is carried counts too, so without the relations it has no answer.
    assert.equal(refuseStaged(ask("rail", 0.3, mass, undefined, null)).length, 1);
  });

  test("a mean of frames moves and turns by their shares", (): void => {
    const mean = (link: (id: string) => number): IAutoMovieResolvedFrame =>
      derived({ type: "between", members: [1, 3].map((weight) => ({ frame: { type: "world" }, weight })) }, [fixed(0, link("foot")), fixed(0, link("bar"), 0.8)]);
    const w: number = Math.PI / 30;
    const { place, axes } = acceptStaged(ask("hinge", 6, mean));
    near(place, [0.6 * w, 0.6 * w * w, 0.6 * w * w * w, 0.6 * w * w * w * w]);
    assert.ok(axes[0]! >= 0.75 * w && axes[0]! < 0.75 * w * 1.1);
    assert.equal(axes[1], Infinity);
    // Near half a turn between both the mean can lose its direction.
    assert.equal(acceptStaged(ask("hinge", 110, mean)).axes[0], Infinity);
  });

  test("a frame that looks at another one turns no slower than its target passes", (): void => {
    const aimed = (upright?: { readonly axis: IAutoMovieVector3; readonly toward: IAutoMovieVector3 }) => (link: (id: string) => number): IAutoMovieResolvedFrame =>
      derived(
        { type: "aimed", from: { type: "world" }, toward: { type: "world" }, axis: { x: 0, y: 1, z: 0 }, ...(upright === undefined ? {} : { upright }) },
        [fixed(0, link("foot")), fixed(0, link("block"))],
      );
    // The block passes 1 metre above the foot, 0.3 metres beside it at the begin and 0.6 at the end.
    const fastest: number = 0.3 / (1 + 0.3 ** 2);
    for (const upright of [undefined, { axis: { x: 0, y: 0, z: 1 }, toward: { x: 0, y: 0, z: 1 } }]) {
      const { place, axes } = acceptStaged(ask("rail", 0.3, aimed(upright)));
      near(place, [0, 0, 0, 0]);
      assert.ok(axes[0]! >= fastest && axes[0]! < 1.3 * fastest);
    }
    // One that passes through the frame itself has no direction for a moment.
    const through = acceptStaged(ask("rail", 0.3, (link) => derived(
      { type: "aimed", from: { type: "world" }, toward: { type: "world" }, axis: { x: 0, y: 1, z: 0 } }, [{ ...fixed(0, link("foot")), transform: { position: { x: 0.4, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as IAutoMovieResolvedFrame, fixed(0, link("block"))],
    )));
    assert.equal(through.axes[0], Infinity);
  });

  test("a frame that stays where it was does not move, and none that turns can look at it", (): void => {
    const held = (link: (id: string) => number): IAutoMovieResolvedFrame =>
      derived({ type: "held", frame: { type: "world" }, at: { type: "instant", id: "then" } }, [fixed(0, link("block"))]);
    const { place, axes } = acceptStaged(ask("rail", 0.3, held));
    near(place, [0, 0, 0, 0]);
    near(axes, [0, 0, 0, 0]);
    near(acceptStaged(ask("rail", 0.3, held, "block")).place, [0.3, 0, 0, 0]);
    assert.equal(refuseStaged(ask("hinge", 90, held, "bar")).length, 1);
  });

  test("a frame of another movement moves as its own curves do, while they are known", (): void => {
    const { staging, pieces } = stand([pair], 0);
    const alone: IAutoMovieResolvedFrame = derived({ type: "base", frame: { type: "body", body: "body-0" } }, [fixed(0, 0)]);
    const ask = (start: number, end: number): IAutoMovieStagingResult<AutoMovieKinematicsFrameVariation.IVariation> =>
      AutoMovieKinematicsFrameVariation.bound({ staging, pieces, interval, frame: alone, in: fixed(0, 0), tracks: [movingTrack(alone, { x: 0.3, y: 0.4, z: 0 }, { start, end })] });
    const { place, axes } = acceptStaged(ask(0, 4));
    near(place, [0.5, 0, 0, 0]);
    near(axes, [0, 0, 0, 0]);
    assert.equal(refuseStaged(ask(0, 1.5)).length, 1);
    assert.equal(refuseStaged(AutoMovieKinematicsFrameVariation.bound({ staging, pieces, interval, frame: alone, in: null })).length, 1);
  });

  test("a frame on a loose part moves as its own curves do", (): void => {
    const { staging, pieces } = stand([pair], 0);
    const loose: IAutoMovieResolvedFrame = { type: "loose", body: 0, site: 0, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const track = movingTrack(loose, { x: 0.3, y: 0.4, z: 0 }, { start: 0, end: 4 });
    near(acceptStaged(AutoMovieKinematicsFrameVariation.bound({ staging, pieces, interval, frame: loose, in: fixed(0, 0), tracks: [track] })).place, [0.5, 0, 0, 0]);
    assert.equal(refuseStaged(AutoMovieKinematicsFrameVariation.bound({ staging, pieces, interval, frame: loose, in: null })).length, 1);
  });

  /** A body at rest at the place of the second one of `stand`, 3 metres along `+X`, with these solids 1 metre below the block. */
  const below = (solids: IAutoMovieRig["links"][number]["solids"]): IAutoMovieRig =>
    ({ type: "rig", id: "below", location: { file: "below.ts", line: 1, column: 1 }, sites: [], materials: [{ id: "stone", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }], links: [{ id: "whole", mass: null, solids }] });
  const box = (id: string, x: number, y: number, halfX: number, tilt: number = 0): IAutoMovieRig["links"][number]["solids"][number] => ({
    kind: "box", id, material: "stone", halfExtents: { x: halfX, y: 0.5, z: 5 },
    transform: { position: { x: x - 3, y, z: 0 }, rotation: { x: 0, y: 0, z: Math.sin(tilt / 2), w: Math.cos(tilt / 2) } },
  });
  /** Let the block slide by 0.3 metres a second over them and lay a frame straight down from it. */
  const lay = (
    solids: IAutoMovieRig["links"][number]["solids"], during: { readonly start: number; readonly end: number } = interval,
  ): IAutoMovieStagingResult<AutoMovieKinematicsFrameVariation.IVariation> => {
    const { staging, pieces } = stand([pair, below(solids)], 0);
    const rig: IAutoMovieResolvedRig = staging.bodies[0]!.rig;
    return AutoMovieKinematicsFrameVariation.bound({
      staging, pieces: move(pieces, 0, rig.coordinates.findIndex((one) => one.of === "rail"), [0, 0.3, 0, 0]), interval: during, in: null,
      frame: derived({ type: "projected", from: { type: "world" }, onto: ["body-1"] }, [fixed(0, rig.links.findIndex((one) => one.id === "block"))], [1]),
    });
  };

  test("a frame that is laid onto a flat face moves by the speed of its line over the cosine of the slope", (): void => {
    for (const tilt of [0, 0.4, -0.7]) {
      const { place, axes } = acceptStaged(lay([box("face", 0, -1, 5, tilt)]));
      near(place, [0.3 / Math.cos(tilt), 0, 0, 0]);
      near(axes, [0, 0, 0, 0]);
    }
  });

  test("a frame that is laid onto a ball moves and turns no slower than the ball is steep", (): void => {
    const { place, axes } = acceptStaged(lay([{ kind: "sphere", id: "ball", material: "stone", radius: 2, transform: { position: { x: -3, y: -2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }]));
    // At the end it is 0.6 metres beside the middle of the ball.
    const fastest: number = 0.3 / Math.sqrt(1 - 0.3 ** 2);
    assert.ok(place[0]! >= fastest && place[0]! < 1.5 * fastest);
    assert.ok(axes[0]! >= fastest / 2 && axes[0]! < 6 * fastest);
    assert.equal(place[1], Infinity);
  });

  /** A ground through `-1` at the origin, over 10 metres. */
  const over = (rule: Extract<IAutoMovieRig["links"][number]["solids"][number], { readonly kind: "terrain" }>["ground"]["rule"]): IAutoMovieRig["links"][number]["solids"][number] => ({
    kind: "terrain", id: "ground", material: "stone",
    ground: { kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", rule, boundary: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }], holes: [] },
  });

  test("a frame that is laid onto a ground moves by its climb, and turns by its twist", (): void => {
    const plane = acceptStaged(lay([over({ kind: "plane", originHeight: -1, slopeX: 0.4, slopeZ: 0.3 })]));
    // It follows the climb along the way alone. The bound counts the whole slope.
    assert.ok(plane.place[0]! >= 0.3 * Math.sqrt(1.16) && plane.place[0]! <= 0.3 * Math.sqrt(1.25) + 1e-9);
    near(plane.place.slice(1), [0, 0, 0]);
    near(plane.axes, [0, 0, 0, 0]);
    const twisted = acceptStaged(lay([over({ kind: "heightfield", originX: -5, originZ: -5, spacingX: 10, spacingZ: 10, columns: 2, rows: 2, samples: [-0.5, -1.5, -1.5, -0.5] })]));
    assert.ok(twisted.place[0]! >= 0.3 && twisted.place[0]! < 0.31);
    // The climb across the way grows by 0.02 for each metre.
    assert.ok(twisted.axes[0]! >= 0.3 * 0.02 && twisted.axes[0]! < 0.1);
  });

  test("a frame that is laid onto a mesh moves by the cosine of its face, and one that comes to its edge has no bound", (): void => {
    const sheet = (from: number, to: number): IAutoMovieRig["links"][number]["solids"][number] => ({
      kind: "mesh", id: "sheet", material: "stone", closed: false, indices: Uint32Array.from([0, 1, 2, 0, 2, 3]),
      transform: { position: { x: -3, y: -1, z: 0 }, rotation: { x: 0, y: 0, z: Math.sin(0.2), w: Math.cos(0.2) } },
      positions: Float64Array.from([from, 0, -1, from, 0, 1, to, 0, 1, to, 0, -1]),
    });
    const { place, axes } = acceptStaged(lay([sheet(-4, 4)]));
    near(place, [0.3 / Math.cos(0.4), 0, 0, 0]);
    near(axes, [0, 0, 0, 0]);
    assert.equal(acceptStaged(lay([sheet(0.45, 4)])).place[0], Infinity);
  });

  test("a frame whose line passes over an edge has no bound, and one beside it has", (): void => {
    // The block goes from 0.3 to 0.6, and a step begins at 0.45.
    const stairs = [box("low", 0, -1, 5), box("high", 5.45, -0.7, 5)];
    assert.equal(acceptStaged(lay(stairs)).place[0], Infinity);
    near(acceptStaged(lay(stairs, { start: 1, end: 1.1 })).place, [0.3, 0, 0, 0]);
    // A time in which the line goes by less than the tolerance gains nothing by a shorter one.
    assert.equal(refuseStaged(lay(stairs, { start: 1.4999, end: 1.5001 })).length, 1);
    assert.equal(refuseStaged(lay([box("aside", 9, -1, 0.5)])).length, 1);
  });

  test("a knot inside the interval and a body without a place are refused", (): void => {
    const { staging, pieces } = stand([FOUR_LEGGED_RIG], 0);
    const ask = (own: readonly IAutoMovieResolvedPieces[]) =>
      AutoMovieKinematicsFrameVariation.bound({ staging, pieces: own, interval, frame: fixed(0, staging.bodies[0]?.rig.coordinates[0]?.link ?? -1), in: null });
    assert.equal(refuseStaged(ask(move(pieces, 0, 0, [0, 90, 0, 0], 1.5))).length, 1);
    assert.equal(refuseStaged(ask(pieces.map((one) => ({ ...one, place: null })))).length, 1);
    acceptStaged(ask(pieces));
  });
});
