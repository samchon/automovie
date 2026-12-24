import { isRecord } from "./isRecord";

/** Whether a declared value names a frame, by its tag and the field that tag requires. */
export function isFrameTarget(
  value: unknown,
): value is Readonly<Record<string, unknown>> & { readonly type: string } {
  if (
    !isRecord(value) ||
    typeof value.type !== "string" ||
    !Object.hasOwn(REQUIRED, value.type)
  )
    return false;
  const field: string | null = REQUIRED[value.type]!;
  return field === null || field in value;
}

/** The field each frame target must have. Other unions share some of the tags. */
const REQUIRED: Readonly<Record<string, string | null>> = {
  world: "transform",
  root: null,
  centre: "entity",
  site: "site",
  surface: "under",
  held: "prop",
  worn: "prop",
  string: "site",
  station: "site",
  against: "against",
  link: "link",
  segment: "link",
  place: "name",
  meeting: "role",
  offset: "of",
  extended: "of",
  proportional: "of",
  surfacePatch: "of",
  kept: "of",
  within: "of",
  ring: "of",
  scattered: "of",
  mirror: "plane",
  turn: "of",
  between: "a",
  aimed: "at",
};
