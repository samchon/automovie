import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { MEASURE } from "../authored-measures/MEASURE";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { partPort } from "../part-templates/partPort";

/** Hang a measured mail wall from the two yokes of the wearer's frame. */
export function declareMailPart(
  shell: IAutoMoviePartLeaf,
  size: Readonly<Record<"width" | "height" | "depth", PartMeasure>>,
  { wall, fabric, source }: NonNullable<AutoMovieArchetypeArmour.IPartParams["mail"]>,
  totalKg?: number,
): IAutoMoviePartAssembly {
  const top = MEASURE.times(0.5, size.height);
  const hem = MEASURE.times(-0.5, size.height);
  const front = MEASURE.times(0.5, size.depth);
  const back = MEASURE.times(-0.5, size.depth);
  const ring = (y: PartMeasure, inset: PartMeasure) => {
    const x = MEASURE.less(MEASURE.times(0.5, size.width), inset);
    const z = MEASURE.less(front, inset);
    return [
      { x: MEASURE.times(-1, x), y, z: MEASURE.times(-1, z) },
      { x, y, z: MEASURE.times(-1, z) },
      { x, y, z },
      { x: MEASURE.times(-1, x), y, z },
    ];
  };
  const frame = AutoMovieArchetypePart.frame({
    base: partPort([0, hem, 0], "base"),
    front: partPort([0, top, front], "support"),
    back: partPort([0, top, back], "support"),
  }, shell.sites);
  const mail = AutoMovieArchetypePart.leaf({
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
  return AutoMovieArchetypePart.assemble({
    base: "yoke",
    uses: { yoke: AutoMovieArchetypePart.use(frame), mail: AutoMovieArchetypePart.use(mail) },
    joins: {
      front: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("yoke", "front"), AutoMovieArchetypePart.ref("mail", "front")),
      back: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("yoke", "back"), AutoMovieArchetypePart.ref("mail", "back")),
    },
    ports: { base: AutoMovieArchetypePart.ref("yoke", "base") },
    sites: {
      wear: AutoMovieArchetypePart.ref("yoke", "wear"),
      frontYoke: AutoMovieArchetypePart.ref("yoke", "frontYoke"),
      backYoke: AutoMovieArchetypePart.ref("yoke", "backYoke"),
    },
    ...(totalKg === undefined ? {} : { totalKg }),
  });
}
