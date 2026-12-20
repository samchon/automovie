import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";

/** Only the selected branch and keys participate in this dependency trace. */
declare const context: IAutoMovieCompilerQueryContext;
const scene = context.member("scene", "east");
const performance = scene?.child("performance");
if (performance?.child("type")?.value === "performance")
  performance.child("performers")?.named("guest")?.child("actions");
const placement = context.member("shot", "first")?.child("placement");
if (placement?.child("type")?.value === "path")
  placement.child("keys")?.child(0)?.child("distance");
// @ts-expect-error Author source position is not part of a physical query.
scene?.child("location");
// @ts-expect-error No branch declares this child.
placement?.child("missing");
const label = scene?.child("name");
if (label !== undefined) {
  label.value satisfies string | null;
  // @ts-expect-error A present unnamed scene retains null.
  label.value satisfies string;
}
declare const geometry: IAutoMovieCompilerQueryContext.IProjection<{
  location: { x: number } | null;
  finish?: string | undefined;
}>;
geometry.child("location")?.child("x")?.value satisfies number | undefined;
const finish = geometry.child("finish");
if (finish !== undefined) {
  // @ts-expect-error Presence does not guarantee a defined value.
  finish.value satisfies string;
}
