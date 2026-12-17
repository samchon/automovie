/** Ordered part paths scoped to one assembly and the requested surface family. */
export interface IAssemblyContactPath {
  readonly a: string;
  readonly b: string;
  readonly surface: "solid" | "collider";
}
