import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanInput,
} from "@automovie/interface";

import type { IMirrorWalk } from "./IMirrorWalk";
import { isRecord } from "./isRecord";
import { reflectValue } from "./reflectValue";

/**
 * The left-right mirror image of a composition and its inputs, stated as an
 * ordinary declaration before anything is solved.
 *
 * Branches chosen by a side exchange with their rule, so the image can still
 * be selected. What names no part of a body, such as a phase, an event, a loop
 * or a partner, stays.
 */
export function reflectDeclaration(
  law: Law,
  binding: Binding,
  performer: string,
): { readonly law: Law; readonly binding: Binding } {
  const walk: IMirrorWalk = { performer, row: {}, local: false };
  return {
    law: reflectFields(law, LAW, walk),
    binding: reflectBinding(binding, walk),
  };
}
type Law = Context.IData<IAutoMovieMotionCompose["law"]>;

type Binding = Context.IData<IAutoMovieMotionHumanInput["binding"]>;

function reflectBinding(binding: Binding, walk: IMirrorWalk): Binding {
  if (!binding) return binding;
  const { mirror: _, ...stated } = binding;
  const next = reflectFields(
    stated,
    BINDING,
    walk,
  ) as { -readonly [Key in keyof typeof stated]: typeof stated[Key] };
  const { sided, against, instead } = stated;
  if (sided) next.sided = {
    by: reflectValue(sided.by, walk) as typeof sided.by,
    left: branch(sided.right, walk),
    right: branch(sided.left, walk),
  };
  if (against)
    next.against =
      { ...against, match: branch(against.match, walk), otherwise: branch(against.otherwise, walk) };
  if (instead) next.instead = { ...instead, play: branch(instead.play, walk) };
  return next;
}

/** A branch that is mirrored itself keeps saying so. */
function branch<Branch extends NonNullable<Binding>>(
  binding: Branch,
  walk: IMirrorWalk
): Branch {
  const image = reflectBinding(binding, walk) as Branch;
  return binding.mirror ? { ...image, mirror: true } : image;
}

function reflectFields<Value extends object>(
  value: Value,
  keys: readonly string[],
  walk: IMirrorWalk
): Value {
  const entries: Record<string, unknown> = Object.fromEntries(
    Object.entries(value),
  );
  // One field at a time, so that names an author chose are not read as sides.
  for (const key of keys) if (
    Array.isArray(entries[key]) ||
    isRecord(entries[key])
  )
    entries[key] =
      (reflectValue({ [key]: entries[key] }, walk) as Readonly<Record<string, unknown>>)[key];
  return entries as Value;
}

/** The fields of a composition that state something about a body. */
const LAW: readonly string[] = [
  "timing",
  "base",
  "onBaseFailure",
  "parts",
  "tail",
  "policy",
];

/** The fields of its inputs that do. */
const BINDING: readonly string[] = ["operands", "groups", "timing", "yields"];
