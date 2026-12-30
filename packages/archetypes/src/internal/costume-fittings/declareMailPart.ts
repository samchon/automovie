import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart as Part } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { partPort } from "../part-templates/partPort";

/** Hang a measured mail wall from the two yokes of the wearer's frame. */
export function declareMailPart(
  shell: IAutoMoviePartLeaf,
  size: Readonly<Record<"width" | "height" | "depth", PartMeasure>>,
  { wall, fabric, source }: NonNullable<AutoMovieArchetypeArmour.IPartParams["mail"]>,
  totalKg?: number,
): IAutoMoviePartAssembly {
  const top = M.times(0.5, size.height);
  const hem = M.times(-0.5, size.height);
  const front = M.times(0.5, size.depth);
  const back = M.times(-0.5, size.depth);
  const ring = (y: PartMeasure, inset: PartMeasure) => {
    const x = M.less(M.times(0.5, size.width), inset);
    const z = M.less(front, inset);
    return [
      { x: M.times(-1, x), y, z: M.times(-1, z) },
      { x, y, z: M.times(-1, z) },
      { x, y, z },
      { x: M.times(-1, x), y, z },
    ];
  };
  const frame = Part.frame({
    base: partPort([0, hem, 0], "base"),
    front: partPort([0, top, front], "support"),
    back: partPort([0, top, back], "support"),
  }, shell.sites);
  const mail = Part.leaf({
    element: {
      ...shell.element,
      shape: {
        type: "loft",
        closed: true,
        outer: [ring(hem, 0), ring(top, 0)],
        inner: [ring(hem, wall), ring(top, wall)],
      },
    },
    ports: {
      front: partPort([0, top, front], "base"),
      back: partPort([0, top, back], "base"),
    },
    yields: { type: "sheet", along: "y", fabric, source },
    ...(shell.drawing === undefined ? {} : { drawing: shell.drawing }),
  });
  return Part.assemble({
    base: "yoke",
    uses: { yoke: Part.use(frame), mail: Part.use(mail) },
    joins: {
      front: Part.fixed(Part.ref("yoke", "front"), Part.ref("mail", "front")),
      back: Part.fixed(Part.ref("yoke", "back"), Part.ref("mail", "back")),
    },
    ports: { base: Part.ref("yoke", "base") },
    sites: {
      wear: Part.ref("yoke", "wear"),
      frontYoke: Part.ref("yoke", "frontYoke"),
      backYoke: Part.ref("yoke", "backYoke"),
    },
    ...(totalKg === undefined ? {} : { totalKg }),
  });
}
