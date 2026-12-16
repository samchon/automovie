import { AutoMovieArchetypeTrousers as Trousers } from "@automovie/archetypes";
import { AutoMovieCoreGarmentContact } from "@automovie/core";
import type { IAutoMovieError, IAutoMovieRenderSoftPropFrame, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieMotionGarmentPose as Pose } from "@automovie/motions";
import { AutoMovieRenderGarment } from "@automovie/render";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";

/** A supported fitting study. The supports prescribe the shape, with no wearer or gravity solve. */
export function playgroundTrousers(
  law: IPlaygroundComposition.ITrouserBend | IPlaygroundComposition.ITrouserLift,
  end: number,
): IAutoMovieResult<(seconds: number) => IAutoMovieRenderSoftPropFrame, IAutoMovieError, null> {
  const { subject } = law;
  const lift: boolean = law.name === "AutoMovieMotionGarmentPose.carry";
  if (law.name === "AutoMovieMotionGarmentPose.carry" && !(law.lift > 0 && Number.isFinite(law.lift)))
    return PlaygroundConstraintRefusal.unavailable(
      subject, "entityMotion.cloth.lift", law.lift, "The cut must rise.", "Give a finite positive lift in metres.",
    );
  if (law.name === "AutoMovieMotionGarmentPose.prepare" && !(law.bend > 0 && law.bend < 180))
    return PlaygroundConstraintRefusal.unavailable(
      subject, "entityMotion.cloth.bend", law.bend, "The knee must flex.",
      "Give a backward bend between zero and 180 degrees, excluding both endpoints.",
    );
  const leg: Trousers.ILeg = { thigh: 0.5, ease: 0.08, inseam: 0.72, knee: 0.34 };
  const cut = Trousers.prepare({
    waist: 0.76, seat: 0.92, seatEase: 0.04, rise: 0.32, depth: 0.17, band: 0.035,
    frontShare: 0.36, left: leg, right: leg, segments: 8,
  });
  if (!cut.success) return cut;
  const { topology, fit } = cut.value;
  const indices: number[] = topology.indices.map((i: number): number => topology.particles[i]!);
  const down: Trousers.IBend = { thigh: 0, shin: 0, offset: 0.102 };
  const track: Pose.ITrack = {
    subject, item: subject, cut: "trousers", material: "indigo", topology,
    limit: { bytes: 1e6, observations: 1e5 },
    boundaries: [{ time: 0, support: "form" }, { time: end, support: "form" }],
    fit({ time }) {
      const left: Trousers.IBend = time === 0 || law.name === "AutoMovieMotionGarmentPose.carry"
        ? down : { ...down, shin: -law.bend };
      return fit({ waist: { x: 0, y: 1.1, z: 0 }, left, right: down });
    },
    check(_a, _b, start, finish) {
      // During a lift all particles share one displacement. Their relative positions are constant.
      return AutoMovieCoreGarmentContact.check({
        cloth: { start, end: lift ? start : finish, indices, deviation: 0 },
        clearance: 0, selfClearance: 0.0001, activation: 0, timeTolerance: 1e-6, budget: 128,
      });
    },
  };
  const history = law.name === "AutoMovieMotionGarmentPose.prepare"
    ? Pose.prepare(track)
    : Pose.carry({
      ...track, shape: "minimumJerk",
      boundaries: track.boundaries.map((key) => ({
        ...key, offset: { x: 0, y: key.time === 0 ? 0 : law.lift, z: 0 },
      })),
    });
  if (!history.success) return { ...history, value: null };
  const sample = AutoMovieRenderGarment.prepare([{
    history: history.value,
    finish: {
      id: track.material, baseColor: { r: 0.05, g: 0.1, b: 0.24, a: 1, hex: null },
      roughness: 0.8, metallic: 0,
    },
  }]);
  return { success: true, value: (seconds: number) => sample(seconds)[0]! };
}
