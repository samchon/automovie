import { AutoMovieArchetypeTrousers as Trousers } from "@automovie/archetypes";
import { AutoMovieCoreGarmentContact } from "@automovie/core";
import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieMotionGarmentPose as Pose } from "@automovie/motions";

import { BakedGarment } from "../../baked/BakedGarment";
import type { ITake } from "../../takes/structures/ITake";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";

/** A supported fitting study. The supports prescribe the shape, with no wearer or gravity solve. */
export function playgroundTrousers(
  law: IPlaygroundComposition.ITrouserBend | IPlaygroundComposition.ITrouserLift,
  end: number,
): IAutoMovieResult<ITake.IGarment, IAutoMovieError, null> {
  const { subject } = law;

  if (law.name === "AutoMovieMotionGarmentPose.carry" && !(law.lift > 0 && Number.isFinite(law.lift)))
    return PlaygroundConstraintRefusal.unavailable(
      subject, "entityMotion.cloth.lift", law.lift, "The cut must rise.", "Give a finite positive lift in metres.",
    );
  if (law.name === "AutoMovieMotionGarmentPose.prepare" && !(law.bend > 0 && law.bend < 180))
    return PlaygroundConstraintRefusal.unavailable(
      subject, "entityMotion.cloth.bend", law.bend, "The knee must flex.",
      "Give a backward bend between zero and 180 degrees, excluding both endpoints.",
    );
  const leg: Trousers.ILeg = { thigh: 0.5, ease: 0.04, knee: 0.34, kneeGirth: 0.38, hem: 0.4, passage: 0.33, inseam: 0.72 };
  const even = (value: number): Trousers.IQuarters =>
    ({ frontLeft: value, frontRight: value, backLeft: value, backRight: value });
  const waist = { x: 0, y: 1.1, z: 0 };
  const rise = 0.32;
  const cut = Trousers.prepare({
    waist: even(0.19), waistEase: even(0), seat: even(0.23), seatEase: even(0.01),
    crotch: { front: 0.335, back: 0.355 }, crotchEase: { front: 0, back: 0.01 }, centre: { front: 0.01, back: 0.03 },
    rise, depth: 0.17, band: 0.035, left: leg, right: leg, segments: 8, levels: [], darts: [],
    allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
  });
  if (!cut.success) return cut;
  const { topology, fit } = cut.value;
  const indices: number[] = topology.indices.map((i: number): number => topology.particles[i]!);
  const down: Trousers.IBend = { thigh: 0, shin: 0, offset: 0.102 };
  const motion: ITake.IGarment["motion"] = law.name === "AutoMovieMotionGarmentPose.carry"
    ? { type: "lift", metres: law.lift }
    : {
      type: "bend", knee: waist.y - rise - leg.knee,
      radians: law.bend * Math.PI / 180, ...cut.value.sections("left"),
    };
  let entry: number[] = [];
  let arc: ReturnType<typeof BakedGarment.bend> | undefined;
  const track: Omit<Pose.ITrack, "check"> = {
    subject, item: subject, cut: "trousers", material: "indigo", topology,
    limit: { bytes: 1e6, observations: 1e5 },
    boundaries: [{ time: 0, support: "form" }, { time: end, support: "form" }],
    fit({ time }) {
      const left: Trousers.IBend = time === 0 || law.name === "AutoMovieMotionGarmentPose.carry"
        ? down : { ...down, shin: -law.bend };
      const result = fit({ waist, left, right: down });
      if (!result.success || motion.type === "lift") return result;
      if (time === 0) {
        entry = Array.from(result.value.positions);
        arc = BakedGarment.bend(entry, motion, end);
        return result;
      }
      // The independent fit checks that the cut admits this turn. Use the
      // curve's exact endpoint for the contact chord, history and baked take.
      const positions = arc!.turn(motion.radians);
      if (positions.some((x, i) => Math.abs(x - result.value.positions[i]!) > 16 * Number.EPSILON))
        return PlaygroundConstraintRefusal.unavailable(
          subject, "entityMotion.cloth.bend", motion.radians,
          "The supported path misses its fitted endpoint.",
          "Start with a vertical thigh and shin in the knee support plane.",
        );
      return { success: true, value: { positions } };
    },
  };
  function check(
    start: ArrayLike<number>,
    finish: ArrayLike<number>,
    envelope: Pick<AutoMovieCoreGarmentContact.IMotion, "deviation" | "vertexDeviations">,
  ) {
    return AutoMovieCoreGarmentContact.check({
      cloth: { start, end: finish, indices, ...envelope },
      clearance: 0, selfClearance: 0.0001, activation: 0, timeTolerance: 1e-6, budget: 128,
    });
  }
  const history = motion.type === "bend"
    ? Pose.prepare({
      ...track,
      admit(_a, _b, start, finish) {
        const bend = arc!;
        // Each subdivision observes exactly one new physical configuration.
        const capacity = Math.floor(track.limit.observations / topology.masses.length);
        let samples = track.boundaries.length;
        const angle = motion.radians;
        // All moving sections follow one monotone angle. There is no external
        // obstacle, so a sweep over that angle covers the entire motion.
        function inspect(a: number, b: number, left: ArrayLike<number>, right: ArrayLike<number>): AutoMovieCoreGarmentContact.Result {
          const result = check(left, right, bend.envelope(a, b));
          if (result.success || result.value?.first?.kind !== "unresolved" ||
              b - a <= angle * 1e-6) return result;
          if (samples >= capacity) return result;
          ++samples;
          const mid = (a + b) / 2;
          const half = bend.turn(mid);
          const first = inspect(a, mid, left, half);
          return first.success ? inspect(mid, b, half, right) : first;
        }
        const result = inspect(0, motion.radians, start, finish);
        return result.success ? { success: true, value: bend.at } : { ...result, value: null };
      },
    })
    : Pose.carry({
      ...track, shape: "minimumJerk",
      check(_a, _b, start) {
        entry = Array.from(start);
        // All particles share the displacement. Their relative positions are constant.
        return check(start, start, { deviation: 0 });
      },
      boundaries: track.boundaries.map((key) => ({
        ...key, offset: { x: 0, y: key.time === 0 ? 0 : motion.metres, z: 0 },
      })),
    });
  if (!history.success) return { ...history, value: null };
  return { success: true, value: {
    subject, duration: end,
    // JSON has a single zero, including at the mirrored edge of a material chart.
    topology: { ...topology, flat: topology.flat.map(({ x, y }) => ({
      x: x === 0 ? 0 : x, y: y === 0 ? 0 : y,
    })) },
    start: entry, motion,
    finish: {
      id: track.material, baseColor: { r: 0.05, g: 0.1, b: 0.24, a: 1, hex: null },
      roughness: 0.8, metallic: 0,
    },
  } };
}
