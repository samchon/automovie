import type { IAutoMovieExportError } from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IOtioVersion } from "./IOtioVersion";
import { OTIO_SCHEMAS } from "./OTIO_SCHEMAS";

/** Keep the requested schema versions that the writer has a rule for, and tell the others. */
export function settleOtioSchemas(
  schemas: Readonly<Record<string, number>>,
  errors: IAutoMovieExportError[],
): Readonly<Record<string, number>> {
  return Object.fromEntries(
    Object.entries(schemas).filter((
      [name, version]: [string, number],
    ): boolean => {
      const known: readonly number[] = Object.hasOwn(OTIO_SCHEMAS, name)
        ? OTIO_SCHEMAS[name]!.map((item: IOtioVersion): number => item.version)
        : [];
      if (known.includes(version)) return true;
      errors.push(
        exportError(
          "policy",
          `schemas[${JSON.stringify(name)}]`,
          version,
          known.length === 0
            ? `one of the schemas ${Object.keys(OTIO_SCHEMAS).join(", ")}`
            : `version ${known.join(" or ")}`,
          "The writer has no rule for this version of the schema. The newest is written.",
          "Name a version that is listed, or leave the schema out for the newest.",
        ),
      );
      return false;
    }),
  );
}
