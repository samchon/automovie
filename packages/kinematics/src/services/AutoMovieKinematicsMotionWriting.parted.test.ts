import type {
  IAutoMovieResolvedPartedPieces,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { standBodies } from "../internal/test/standBodies";
import { AutoMovieKinematicsFrameVariation } from "./AutoMovieKinematicsFrameVariation";
import { AutoMovieKinematicsLinkTravel } from "./AutoMovieKinematicsLinkTravel";
import { AutoMovieKinematicsMotionBounding } from "./AutoMovieKinematicsMotionBounding";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

const RIGS: readonly IAutoMovieRig[] = [
  TWO_LEGGED_RIG,
  FOUR_LEGGED_RIG,
  EXCAVATOR_RIG,
];

const frameAt = (
  frames: Float64Array,
  link: number,
): IAutoMovieRigidTransform => {
  const [x, y, z, a, b, c, w] = Array.from(
    frames.subarray(7 * link, 7 * link + 7),
  );
  return {
    position: { x: x!, y: y!, z: z! },
    rotation: { x: a!, y: b!, z: c!, w: w! },
  };
};
const near = (a: ArrayLike<number>, b: ArrayLike<number>): void => {
  assert.equal(a.length, b.length);
  Array.from(a).forEach((one, index) =>
    assert.ok(Math.abs(one - b[index]!) < 1e-9, `${index}: ${one}, ${b[index]}`),
  );
};

/** The first link with a joint that carries another link. */
const chooseLink = ({ links }: IAutoMovieResolvedRig): number =>
  links.findIndex(({ last }, link) => link > 1 && last > link);

describe("A link that came off its body", (): void => {
  test("stands by its own frame, carries what hangs on it, and is no longer moved or weighed", (): void => {
    for (const declared of RIGS) {
      const rig = acceptStaged(
        AutoMovieKinematicsRigAdmission.admit({ rig: declared }),
      );
      const off: number = chooseLink(rig);
      const { first, last } = rig.links[off]!;
      const velocity = {
        linear: { x: 0.3, y: -0.2, z: 1 },
        angular: { x: 20, y: -35, z: 50 },
      };
      const pose: IAutoMovieResolvedPose.IBody = {
        body: 0,
        root: {
          position: { x: 1, y: 2, z: 3 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        values: Float64Array.from(rig.coordinates, ({ rest }, c) => rest + c),
        velocity,
        rates: Float64Array.from(rig.coordinates, (_, c) => 3 + c),
      };
      const sweep = (
        one: IAutoMovieResolvedPose.IBody,
      ): AutoMovieKinematicsTreeSweep.ISweep =>
        acceptStaged(
          AutoMovieKinematicsTreeSweep.sweep({
            rig,
            pose: one,
            want: {
              velocities: true,
              mass: true,
              derivatives: Int32Array.of(last),
            },
          }),
        );
      const whole = sweep(pose);
      const speeds = Array.from(
        whole.velocities!.subarray(6 * off, 6 * off + 6),
      );
      const frame = frameAt(whole.frames, off);
      const parted: IAutoMovieResolvedPose.IBody = {
        ...pose,
        // Whatever carried it moves on without it.
        root: { ...pose.root, position: { x: 5, y: 0, z: 0 } },
        values: pose.values.map((value, c) => (c < first ? value + 9 : value)),
        parted: [
          {
            link: off,
            frame,
            velocity: {
              linear: { x: speeds[0]!, y: speeds[1]!, z: speeds[2]! },
              angular: { x: speeds[3]!, y: speeds[4]!, z: speeds[5]! },
            },
          },
        ],
      };
      const loose = sweep(parted);
      near(
        loose.frames.subarray(7 * off, 7 * last + 7),
        whole.frames.subarray(7 * off, 7 * last + 7),
      );
      near(
        loose.velocities!.subarray(6 * off, 6 * last + 6),
        whole.velocities!.subarray(6 * off, 6 * last + 6),
      );

      const width: number = 6 + rig.coordinates.length;
      const [matrix] = loose.derivatives!;
      const own: number = first + rig.links[off]!.count;
      for (let row = 0; row < 6; ++row)
        for (let column = 0; column < 6 + own; ++column)
          assert.equal(matrix![row * width + column], 0);

      const hung: number = rig.links
        .slice(off, last + 1)
        .reduce(
          (sum, { id }) =>
            sum + declared.links.find((one) => one.id === id)!.mass!.mass,
          0,
        );
      assert.ok(Math.abs(whole.mass!.mass - hung - loose.mass!.mass) < 1e-9);
      for (let row = 0; row < 3; ++row)
        for (let c = first; c < rig.coordinates.length; ++c) {
          const { link } = rig.coordinates[c]!;
          if (link >= off && link <= last)
            assert.equal(loose.mass!.derivative[row * width + 6 + c], 0);
        }
    }
  });

  /**
   * A body stands for four seconds, and a link of it flies away from the second 1.5 on. A
   * second body that begins at 2 s cuts the curves of the first there.
   */
  const stage = (declared: IAutoMovieRig) => {
    const related = relateBodies({
      bodies: [
        { rig: declared },
        { rig: EXCAVATOR_RIG, id: "beside", from: 2 },
      ],
      relations: [],
      end: 4,
    });
    const { rig } = related.staging.bodies[0]!;
    const link: number = chooseLink(rig);
    const pieces: readonly IAutoMovieResolvedPieces[] = standBodies(related);
    const { frames } = acceptStaged(
      AutoMovieKinematicsTreeSweep.sweep({
        rig,
        want: {},
        pose: {
          body: 0,
          root: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          values: Float64Array.from(rig.coordinates, ({ rest }) => rest),
          velocity: null,
          rates: null,
        },
      }),
    );
    const { position, rotation } = frameAt(frames, link);
    const curve = (
      kind: "place" | "attitude",
      rows: readonly (readonly number[])[],
    ): IAutoMovieStagedCurve => ({
      kind,
      width: kind === "place" ? 3 : 4,
      times: Float64Array.of(1.5, 4),
      coefficients: Float64Array.from(rows.flat()),
    });
    const flown: IAutoMovieResolvedPartedPieces = {
      link,
      place: curve("place", [
        [position.x, 2, 0, 0],
        [position.y, 1, -0.5, 0],
        [position.z, 0, 0, 0],
      ]),
      attitude: curve("attitude", [
        [rotation.x, 0, 0, 0],
        [rotation.y, 0, 0, 0],
        [rotation.z, 0, 0, 0],
        [rotation.w, 0, 0, 0],
      ]),
    };
    const write = (told: (piece: IAutoMovieResolvedPieces) => boolean) => {
      const given = pieces.map((one) =>
        one.body === 0 && told(one) ? { ...one, parted: [flown] } : one,
      );
      return {
        pieces: given,
        answer: AutoMovieKinematicsMotionWriting.write({
          ...related,
          pieces: given,
          masses: [],
          loose: [],
          events: [],
        }),
      };
    };
    return { ...related, rig, link, position, write };
  };
  const play = (
    motion: IAutoMovieStagedMotion,
    second: number,
    side: "left" | "right" = "right",
  ): Extract<IAutoMovieStagedSampleBody, { type: "present" }> => {
    const { read } = acceptStaged(
      AutoMovieKinematicsMotionPlaying.prepare({ motion }),
    );
    const [body] = read({ second, side }).bodies;
    if (body?.type !== "present") throw new Error("The body is absent.");
    return body;
  };

  test("is written once from the second at which it comes off and played along its curves", (): void => {
    for (const declared of RIGS) {
      const { rig, link, position, write } = stage(declared);
      const motion = acceptStaged(write(() => true).answer);
      const [body] = motion.bodies;
      assert.deepEqual(
        body!.placements.map(({ interval }) => interval),
        [
          { start: 0, end: 1.5 },
          { start: 1.5, end: 4 },
        ],
      );
      assert.deepEqual(
        body!.parted!.map((one) => [one.link, one.interval]),
        [[link, { start: 1.5, end: 4 }]],
      );
      const { last } = rig.links[link]!;
      const rest = play(motion, 0).frames;
      near(play(motion, 1.5, "left").frames, rest);
      const flown = play(motion, 3.5).frames;
      near(flown.subarray(0, 7 * link), rest.subarray(0, 7 * link));
      for (let one = link; one <= last; ++one) {
        near(
          [0, 1, 2].map((c) => flown[7 * one + c]! - rest[7 * one + c]!),
          [4, 2 - 0.5 * 4, 0],
        );
      }
      assert.ok(Math.abs(rest[7 * link]! - position.x) < 1e-9);
    }
  });

  test("stays where it was last and is told where a later entry leaves it out", (): void => {
    for (const declared of RIGS) {
      const { link, write } = stage(declared);
      const { answer } = write(({ interval }) => interval.start < 2);
      assert.ok(refuseStaged(answer).some(({ kind }) => kind === "missing"));
      const motion = answer.value!;
      assert.equal(motion.bodies[0]!.parted!.length, 1);
      near(
        play(motion, 3.5).frames.subarray(7 * link, 7 * link + 7),
        play(motion, 2, "left").frames.subarray(7 * link, 7 * link + 7),
      );
    }
  });

  test("is bounded as a root of its own", (): void => {
    for (const declared of RIGS) {
      const { link, staging, write } = stage(declared);
      const { answer, pieces } = write(() => true);
      const motion = acceptStaged(answer);
      const movements = [
        { type: "motion", motion },
        { type: "pieces", staging, pieces },
      ] as const;
      for (const movement of movements) {
        const ask = (start: number, end: number) =>
          AutoMovieKinematicsLinkTravel.prepare({
            movement,
            interval: { start, end },
            bodies: Int32Array.of(0),
          });
        const travel = acceptStaged(ask(1.5, 3.5));
        assert.equal(travel.links[link]!.parent, -1);
        const out = new Float64Array(3 * travel.links.length);
        travel.vary(Float64Array.of(1.5), Float64Array.of(3.5), out);
        // Four metres aside, half a metre up and down again, and no turn.
        assert.ok(out[3 * link]! >= 4 && out[3 * link]! < 5.5);
        assert.equal(out[3 * link + 1], 0);
        // Whoever asks over the second at which it comes off is told to cut there.
        assert.ok(
          refuseStaged(ask(1, 3.5)).some(({ kind }) => kind === "conflict"),
        );
      }

      const [bound] = acceptStaged(
        AutoMovieKinematicsMotionBounding.bound({
          motion,
          interval: motion.interval,
          bodies: Int32Array.of(0),
          links: false,
        }),
      );
      const { frames } = play(motion, 4);
      assert.ok(bound!.most.x >= frames[7 * link]! - 1e-9);

      const variation = acceptStaged(
        AutoMovieKinematicsFrameVariation.bound({
          staging,
          pieces,
          in: null,
          interval: { start: 2, end: 3 },
          frame: {
            type: "fixed", body: 0, link, site: -1,
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        }),
      );
      // Two metres each second aside and at most half a metre upward or downward.
      assert.ok(variation.place[1]! >= 2 && variation.place[1]! < 2.6);
    }
  });
});
