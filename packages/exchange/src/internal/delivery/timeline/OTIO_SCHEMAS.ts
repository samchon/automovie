import type { IOtioVersion } from "./IOtioVersion";

/**
 * The schemas that the writer knows, each with its versions from the newest to the
 * oldest. A reader decides by these numbers, not by a release of the library.
 *
 * @reference [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO):
 * schema versions and Clip lowering
 */
export const OTIO_SCHEMAS: Readonly<Record<string, readonly IOtioVersion[]>> = {
  Clip: [
    { version: 2 },
    {
      version: 1,
      lower: ({
        media_references,
        active_media_reference_key,
        ...clip
      }: Record<string, unknown>): Record<string, unknown> => ({
        ...clip,
        media_reference: (media_references as Record<string, unknown>)[
          active_media_reference_key as string
        ],
      }),
    },
  ],
  ExternalReference: [{ version: 1 }],
  Gap: [{ version: 1 }],
  LinearTimeWarp: [{ version: 1 }],
  Marker: [{ version: 2 }],
  MissingReference: [{ version: 1 }],
  RationalTime: [{ version: 1 }],
  Stack: [{ version: 1 }],
  TimeRange: [{ version: 1 }],
  Timeline: [{ version: 1 }],
  Track: [{ version: 1 }],
  Transition: [{ version: 1 }],
};
