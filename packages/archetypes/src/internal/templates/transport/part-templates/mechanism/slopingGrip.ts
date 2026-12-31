import type { IPartContact } from "./IPartContact";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import { gripContact } from "./gripContact";
import { times } from "./times";

/** A forward grip in the vertical plane, with local +X along the line and +Y toward the palm. */
export function slopingGrip(
  length: PartMeasure,
  radius: PartMeasure,
  at: PartPoint,
  rise: PartMeasure,
  run: PartMeasure,
): IPartContact {
  return gripContact(length, radius, at, {
    along: [0, rise, run],
    out: [0, run, times(-1, rise)],
  });
}
