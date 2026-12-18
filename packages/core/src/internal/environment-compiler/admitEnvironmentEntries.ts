import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentPlace,
} from "@automovie/interface";

import { createModelError } from "../model-compiler/createModelError";
import { of } from "../rigid-transforms/transform/of";
import { createEnvironmentError } from "./createEnvironmentError";
import { describeEnvironmentFrame } from "./describeEnvironmentFrame";
import { describeEnvironmentId } from "./describeEnvironmentId";

/**
 * Check the names and the stated frames of a declaration.
 *
 * @param errors Takes every finding.
 * @returns The entries whose own statement stands, in order.
 */
export function admitEnvironmentEntries(
  declaration: IAutoMovieEnvironmentDeclaration,
  errors: IAutoMovieArchetypeError[],
): IAutoMovieEnvironmentEntry[] {
  const refuse = (
    path: string,
    value: unknown,
    reason: string,
    fix: string,
  ): number =>
    errors.push(
      createModelError({
        kind: "parameter",
        archetype: declaration.id,
        axis: path,
        value,
        reason,
        fix,
      }),
    );
  // Only the names inside an environment are told apart by their slashes.
  for (const segment of declaration.id.split("/")) {
    const unnamed: string | null = describeEnvironmentId(segment);
    if (unnamed !== null) refuse("id", declaration.id, unnamed, NAME);
  }
  if (
    declaration.seed !== undefined &&
    !Number.isSafeInteger(declaration.seed)
  )
    refuse("seed", declaration.seed, "the seed is no whole number", "state one");
  const { frame } = declaration;
  const tilted: string | null =
    frame === undefined
      ? null
      : describeEnvironmentFrame(of(frame.position, frame.rotation));
  if (tilted !== null) refuse("frame", frame, tilted, FRAME);

  const admitted: Map<string, IAutoMovieEnvironmentEntry> = new Map();
  for (const entry of declaration.entries) {
    const path: string = `entries.${entry.id}`;
    const bad: string | null = describeEnvironmentId(entry.id);
    if (bad !== null) {
      refuse(path, entry.id, bad, NAME);
      continue;
    }
    if (admitted.has(entry.id)) {
      refuse(path, entry.id, `two entries are named "${entry.id}"`, "rename one");
      continue;
    }
    const place: IAutoMovieEnvironmentPlace = entry.place ?? {};
    const wrong: string | null = describeEnvironmentFrame(
      of(
        place.offset ?? { x: 0, y: 0, z: 0 },
        place.turn ?? { x: 0, y: 0, z: 0, w: 1 },
      ),
    );
    if (wrong !== null) {
      errors.push(
        createEnvironmentError(declaration.id, entry.id, "place", {
          kind: "parameter",
          axis: "turn",
          value: place,
          reason: wrong,
          fix: FRAME,
        }),
      );
      continue;
    }
    admitted.set(entry.id, entry);
  }
  return [...admitted.values()];
}

/** How to correct a name. */
const NAME: string =
  'state a name without "/" and without spaces at its ends';

/** How to correct a frame. */
const FRAME: string = "state finite metres and a unit quaternion";
