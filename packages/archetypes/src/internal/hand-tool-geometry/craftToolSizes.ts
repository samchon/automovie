import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";

type Dimension = AutoMovieArchetypeCraftTool.Dimension;

/** The sizes of the parts one craft tool has. */
export function craftToolSizes(
  form: AutoMovieArchetypeCraftTool.IForm,
): readonly Dimension[] {
  return [
    "length",
    "radius",
    "grip",
    "mass",
    ...ENDS[form.end],
    ...(form.stitch === true ? (["stitch"] as const) : []),
    ...(form.butt === "plain"
      ? []
      : form.butt === "eye"
        ? (["eye"] as const)
        : (["knob", "knobLength"] as const)),
  ];
}

const ENDS: Readonly<
  Record<AutoMovieArchetypeCraftTool.IForm["end"], readonly Dimension[]>
> = {
  point: ["tipLength", "tipRadius"],
  hairs: ["tipLength", "tipRadius", "ferrule"],
  loop: ["loop", "wire"],
};
