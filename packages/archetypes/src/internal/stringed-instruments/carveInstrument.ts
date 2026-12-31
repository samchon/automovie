import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { dressModel } from "../detail-forms/dressModel";
import { STRINGED_CELLS } from "./STRINGED_CELLS";
import { STRINGED_DRESS } from "./STRINGED_DRESS";
import { WOOD_SECTIONS } from "./WOOD_SECTIONS";
import { drawBridge } from "./drawBridge";
import { drawPinnedBridge } from "./drawPinnedBridge";
import { drawPlate } from "./drawPlate";

type Row<D extends string> = readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>[];

/** Draw the wood, the fittings and the tuning parts of an instrument, or the parts of its bow. */
export function carveInstrument<Id extends string, D extends string>(
  model: IAutoMovieModelDeclaration<Id, D>,
  detail?: AutoMovieArchetypeDetail.TMode,
): IAutoMovieModelDeclaration<Id, D> {
  model.parts = model.parts.map((part) => ({ roughness: 0.8, ...part }));
  if (detail !== "high") return model;
  const { parts } = model;
  // A guitar's strings turn on posts, and a bowed instrument's on tapered pegs.
  const cast: boolean = parts.some(({ id }) => id === "string1Post");
  const blocks: readonly IDetailForm.Row[] = [
    [
      /^string\dPegHead$/,
      cast ? STRINGED_DRESS.tunerButton : STRINGED_DRESS.pegHead,
    ],
    [/^frog$/, STRINGED_DRESS.celloFrog],
    [/^tipHead$/, STRINGED_DRESS.bowHead],
  ];
  return dressModel(
    model,
    detail,
    cast ? STRINGED_CELLS : [...STRINGED_CELLS, [/^string\dPeg$/, STRINGED_DRESS.peg]],
    () => parts.flatMap((
      { id, shape },
    ): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] => {
      // What `bevelledBlock` declares has four sections.
      const block = shape.type === "loft" && shape.outer.length === 4 && blocks.find((
        [name],
      ) => name.test(id));
      if (block) return [{ part: id, form: block[1] }];
      if (id === "bridge" && cast) {
        const ends = parts.flatMap(({ id: string, shape: end }) => {
          if (end.type !== "strut" || !/^string\dTail$/.test(string)) return [];
          const across = end.from.offset?.z;
          return across === undefined ? [] : [across];
        });
        return [{ part: id, form: drawPinnedBridge<D>(ends) }];
      }
      if (id === "back" || id === "belly")
        return shape.type === "extrusion" ? [{ part: id, form: drawPlate<D>(shape, id === "belly" && !cast) }] : [];
      if (shape.type === "loft") {
        const rows = shape.outer as readonly Row<D>[];
        if (id === "neck" || id === "neckHeel")
          return [{ part: id, form: AutoMovieArchetypeSketch.loft(rows.map((row) => WOOD_SECTIONS.roundedBack(row))) }];
        // Frets lie straight across a guitar's board.
        if (id === "tailpiece" || id === "fingerboard" && !cast)
          return [{ part: id, form: AutoMovieArchetypeSketch.loft(rows.map((row) => WOOD_SECTIONS.crownedFace(row))) }];
        if (id === "pegbox")
          return [{ part: id, form: AutoMovieArchetypeSketch.loft(rows.map((row) => WOOD_SECTIONS.trough(row))) }];
        if (id === "bridge") return [{ part: id, form: drawBridge<D>(rows) }];
      }
      return [];
    }),
  );
}
