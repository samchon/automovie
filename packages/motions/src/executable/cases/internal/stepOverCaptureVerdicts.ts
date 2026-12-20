import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import type { everydayVerdicts } from "./everydayVerdicts";

/** Judge the displayed soles over the closed kerb slab and at each landing. */
export function stepOverCaptureVerdicts(
  { motion, reader }: everydayVerdicts.IPlayback,
  events: readonly [number, number, number, number],
): IMotionCaptureCase.IVerdict[] {
  const observed = motion.stepOver(reader, {
    subject: "a", action: "stepOver", rate: { numerator: 120, denominator: 1 },
  });
  if (!observed.success)
    return [{ name: "displayed crossing", passed: false, detail: JSON.stringify(observed.errors) }];
  const tolerance = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
  return (["lead", "trail"] as const).flatMap((phase) => {
    const swing = observed.value[phase];
    const { side, heel, ball, toe, required, landingHeight } = swing;
    const sites = [heel, ball, toe];
    const plants = reader.contacts.filter((row) =>
      row.performer === "a" && row.action === "stepOver" &&
      row.part === `${side}Foot` && row.kind === "plant");
    const index = phase === "lead" ? 0 : 2;
    return [
      {
        name: `${side} heel, ball and toe clear the kerb`,
        passed: sites.every(({ clearance }) =>
          clearance !== null && Number.isFinite(clearance.value) && clearance.value >= required - tolerance),
        detail: JSON.stringify({ required, heel, ball, toe }),
      },
      {
        name: `${side} foot lands beyond the kerb and bears on the floor`,
        passed: sites.every(({ beyond }) => beyond > 0) && Math.abs(landingHeight) <= tolerance &&
          plants.length === 2 && plants[0]!.end === events[index] && plants[1]!.start === events[index + 1],
        detail: JSON.stringify({ landingHeight, plants, heel, ball, toe }),
      },
    ];
  });
}
