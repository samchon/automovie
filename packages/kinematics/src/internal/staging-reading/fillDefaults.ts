import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { PlainStatement } from "./PlainStatement";
import { bodyLayout } from "./bodyLayout";
import { fillTolerance } from "./fillTolerance";
import { frameSite } from "./frameSite";
import { measuredFriction } from "./measuredFriction";
import { pairFriction } from "./pairFriction";

/**
 * State what a statement leaves to the staging and to the materials: tolerances, weight and friction.
 *
 * A friction that one side alone states is assumed for the pair, with a warning. Where neither
 * side states one it stays open, and a solve that needs it tells what it assumes.
 */
export function fillDefaults(
  reading: IReading,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  statement: PlainStatement,
  { frames }: INamedParts,
): PlainStatement {
  const full: PlainStatement = fillTolerance(reading, statement);
  if (full.type === "goal" || full.type === "path" || full.type === "keys")
    return { ...full, weight: full.weight ?? 1 };
  if (full.type !== "relation") return full;
  if (full.friction !== undefined)
    return { ...full, weight: full.weight ?? 1 };
  const a: IAutoMovieRigMaterial | undefined = materialOf(frames[0]!);
  const b: IAutoMovieRigMaterial | undefined = materialOf(frames[1]!);
  const friction: number | undefined = pairFriction(a, b);
  if (
    friction !== undefined &&
    measuredFriction(a, b) === undefined &&
    (a?.friction === undefined) !== (b?.friction === undefined)
  )
    AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
      warning: true, kind: "missing", segments: [...segments, "friction"], value: friction, expected: "A friction of both sides",
      reason: `Only one side of "${full.id}" states a friction. Its ${friction} is assumed for the pair.`,
      fix: "State the friction of the material on the other side, or that of this relation.",
    });
  return {
    ...full,
    weight: full.weight ?? 1,
    ...(friction === undefined ? {} : { friction }),
  };

  function materialOf(
    frame: IAutoMovieResolvedFrame,
  ): IAutoMovieRigMaterial | undefined {
    const material: string | undefined = frameSite(reading, frame)?.material;
    if (material === undefined || frame.type === "derived") return undefined;
    const materials: readonly IAutoMovieRigMaterial[] | undefined =
      reading.rigs[frame.body]!.rig.materials;
    if (materials === undefined) return undefined;
    const layout: AutoMovieGeometryRigReadingOperations.IRigLayout | null = bodyLayout(reading, frame.body);
    const index: number | undefined = layout?.names.materials.get(material);
    return index === undefined ? undefined : materials[index];
  }
}
