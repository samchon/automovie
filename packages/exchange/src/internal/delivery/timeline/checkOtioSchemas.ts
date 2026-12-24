import type { IAutoMovieExportError } from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IOtioVersion } from "./IOtioVersion";
import { OTIO_SCHEMAS } from "./OTIO_SCHEMAS";

/** List each requested schema version that the writer has no rule for. */
export function checkOtioSchemas(
  schemas: Readonly<Record<string, number>>,
): IAutoMovieExportError[] {
  return Object.entries(schemas).flatMap(
    ([name, version]: [string, number]): IAutoMovieExportError[] => {
      const known: readonly number[] = Object.hasOwn(OTIO_SCHEMAS, name)
        ? OTIO_SCHEMAS[name]!.map((item: IOtioVersion): number => item.version)
        : [];
      if (known.includes(version)) return [];
      return [
        exportError(
          "policy",
          `schemas[${JSON.stringify(name)}]`,
          version,
          known.length === 0
            ? `one of the schemas ${Object.keys(OTIO_SCHEMAS).join(", ")}`
            : `version ${known.join(" or ")}`,
          "The writer has no rule for this version of the schema.",
          "Name a version that is listed, or leave the schema out for the newest.",
        ),
      ];
    },
  );
}
