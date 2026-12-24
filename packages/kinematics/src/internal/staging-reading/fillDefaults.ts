import type { IAutoMovieRigMaterial, IAutoMovieResolvedFrame } from "@automovie/interface";

import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { PlainStatement } from "./PlainStatement";
import { fillTolerance } from "./fillTolerance";
import { frameSite } from "./frameSite";
import { pairFriction } from "./pairFriction";

/** State what a statement leaves to the staging and to the materials: tolerances, weight and friction. */
export function fillDefaults(reading: IReading, statement: PlainStatement, { frames }: INamedParts): PlainStatement {
  const full: PlainStatement = fillTolerance(reading, statement);
  if (full.type === "goal" || full.type === "path" || full.type === "keys") return { ...full, weight: full.weight ?? 1 };
  if (full.type !== "relation") return full;
  const friction: number | undefined = full.friction ?? pairFriction(materialOf(frames[0]!), materialOf(frames[1]!));
  return { ...full, weight: full.weight ?? 1, ...(friction === undefined ? {} : { friction }) };

  function materialOf(frame: IAutoMovieResolvedFrame): IAutoMovieRigMaterial | undefined {
    const material: string | undefined = frameSite(reading, frame)?.material;
    return material === undefined || frame.type === "derived" ? undefined
      : reading.rigs[frame.body]!.rig.materials!.find(({ id }): boolean => id === material);
  }
}
