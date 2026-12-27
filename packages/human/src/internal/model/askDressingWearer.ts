import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieDressing,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanScope } from "./readHumanScope";

/**
 * Ask the generator of a dressing's wearer for the surface that clothes lie on.
 *
 * @returns `null` where the wearer is a stated surface, a person or a skin, which are
 *   measured here, or where the source is no dressing.
 */
export function askDressingWearer(
  request: IAutoMovieCompilerRequest,
  source: IAutoMovieCompilerModel.IProduct[0],
): IAutoMovieResult<
  IAutoMovieModelProducts["wearer"],
  Finding,
  IAutoMovieModelProducts["wearer"] | null
> | null {
  if (typeof source === "string" || "key" in source) return null;
  if (("target" in source ? source.target : source.type) !== "dressing")
    return null;
  // The wearer that a dressing states itself is found only inside of that dressing.
  const bound: IAutoMovieCompilerRequest = "target" in source
    ? request
    : request.with(source);
  const outer: readonly IAutoMovieCompilerOwner[] = "target" in source
    ? (source.scope ?? [])
    : [];
  const own: readonly IAutoMovieCompilerOwner[] = [
    ...outer,
    { type: "dressing", id: source.id },
  ];
  const found = bound.run<IAutoMovieCompilerSelection<Lender> | null, IAutoMovieModelReader.Finding>(
    { selection: { target: "dressing", id: source.id, scope: outer } },
    (context) => {
      const wearer = context.member("dressing", source.id, outer)?.field("wearer")?.value;
      if (!wearer || wearer.type === "surface")
        return { success: true, value: null };
      const target = wearer.type === "reference" ? wearer.target : wearer.type;
      if (target === "human" || target === "skin")
        return { success: true, value: null };
      const stated: readonly IAutoMovieCompilerOwner[] | undefined = wearer.type === "reference" ? wearer.scope : own;
      const scope: readonly IAutoMovieCompilerOwner[] = readHumanScope(own, stated,
        (path) => (context.member(target, wearer.id, path) ? path : undefined)) ?? stated ?? [];
      return { success: true, value: { target, id: wearer.id, scope } };
    },
  );
  if (!found.success) return found;
  return found.value && bound.model.product(found.value, { type: "wearer" });
}

type Finding = IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">;

/** The kinds of body that are measured by whoever makes them. */
type Lender = Exclude<
  Extract<IAutoMovieDressing["wearer"], { readonly type: "reference" }>["target"],
  "human" | "skin"
>;
