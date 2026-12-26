import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { dressModel } from "../detail-forms/dressModel";
import { STRINGED_DRESS } from "./STRINGED_DRESS";
import { blockCell } from "./blockCell";
import { drawBridge } from "./drawBridge";
import { drawPinnedBridge } from "./drawPinnedBridge";
import { drawPlate } from "./drawPlate";

type Row<D extends string> = readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>[];

/** Parts of one straight cell. */
const CELLS: readonly IDetailForm.Row[] = [
  [/^scroll$/, STRINGED_DRESS.scroll],
  [/^scrollEyes$/, STRINGED_DRESS.scrollEyes],
  [/^(nut|saddle)$/, STRINGED_DRESS.strip],
  [/^winding$/, STRINGED_DRESS.winding],
  [/^string\dPost$/, STRINGED_DRESS.tunerPost],
  [/^string\dGear$/, STRINGED_DRESS.tunerCase],
];

/** Draw the wood, the fittings and the tuning parts of an instrument, or the parts of its bow. */
export function carveInstrument<Id extends string, D extends string>(
  model: IAutoMovieModelDeclaration<Id, D>,
  detail?: Detail.TMode,
): IAutoMovieModelDeclaration<Id, D> {
  model.parts = model.parts.map((part) => ({ roughness: 0.8, ...part }));
  const { parts } = model;
  // A guitar's strings turn on posts, and a bowed instrument's on tapered pegs.
  const cast: boolean = parts.some(({ id }) => id === "string1Post");
  const blocks: readonly IDetailForm.Row[] = [
    [/^string\dPegHead$/, cast ? STRINGED_DRESS.tunerButton : STRINGED_DRESS.pegHead],
    [/^frog$/, STRINGED_DRESS.celloFrog],
    [/^tipHead$/, STRINGED_DRESS.bowHead],
  ];
  return dressModel(
    model,
    detail,
    cast ? CELLS : [...CELLS, [/^string\dPeg$/, STRINGED_DRESS.peg]],
    () => parts.flatMap((part): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] => {
      const { id, shape } = part;
      const block = blocks.find(([name]) => name.test(id));
      const cell = block && blockCell<D>(part);
      if (cell) return [{ part: id, form: block[1]<D>(cell) }];
      if (id === "bridge" && cast) return [{ part: id, form: drawPinnedBridge<D>(blockCell<D>(part)!, parts) }];
      if (id === "back" || id === "belly")
        return shape.type === "extrusion" ? [{ part: id, form: drawPlate<D>(shape, id === "belly" && !cast) }] : [];
      if (shape.type === "loft") {
        const rows = shape.outer as readonly Row<D>[];
        if (id === "neck" || id === "neckHeel") return [{ part: id, form: Sketch.loft(rows.map(roundedBack)) }];
        // Frets lie straight across a guitar's board.
        if (id === "tailpiece" || id === "fingerboard" && !cast)
          return [{ part: id, form: Sketch.loft(rows.map(crownedFace)) }];
        if (id === "pegbox") return [{ part: id, form: Sketch.loft(rows.map(trough)) }];
        if (id === "bridge") return [{ part: id, form: drawBridge<D>(rows) }];
      }
      if (shape.type !== "tube" || (id !== "heelButton" && id !== "tailButton" && id !== "screw")) return [];
      const { outer, y } = shape.stations[1]!;
      const ring = (at: number, radius: number) => {
        const extent = scaled(radius, outer);
        const opposite = scaled(-1, extent);
        return Sketch.section<D>(scaled(at, y), [
          { point: [extent, 0] }, { point: [0, extent] },
          { point: [opposite, 0] }, { point: [0, opposite] },
        ]);
      };
      // Leave full-width collars on either side of the bow button's recessed grip.
      return [{
        part: id,
        form: id === "screw"
          ? Sketch.loft([ring(0, 0.8), ring(0.1, 1), ring(0.2, 1), ring(0.3, 0.82),
              ring(0.75, 0.82), ring(0.85, 1), ring(1, 1)])
          : Sketch.loft([ring(0, 0.85), ring(0.45, 0.55), ring(0.85, 1), ring(1, 0.9)]),
      }];
    }),
  );
}

/** The four sides of a level section with the eight corners of chamferedSection. */
function sides<D extends string>(row: Row<D>) {
  return { y: row[0]!.y, right: row[2]!.x, left: row[7]!.x, face: row[4]!.z, back: row[0]!.z };
}

function mix<D extends string>(share: number, from: IDetailForm.Length<D>, to: IDetailForm.Length<D>) {
  return sum(scaled(1 - share, from), scaled(share, to));
}

/** A neck that is round behind its flat face. */
function roundedBack<D extends string>(row: Row<D>) {
  const { y, right, left, face, back } = sides(row);
  const middle = mix(0.5, back, face);
  const shoulder = mix(0.15, back, face);
  return Sketch.section<D>(y, [
    { point: [right, face], corner: true },
    { point: [left, face], corner: true },
    { point: [left, middle] },
    { point: [scaled(0.7, left), shoulder] },
    { point: [0, back] },
    { point: [scaled(0.7, right), shoulder] },
    { point: [right, middle] },
  ]);
}

/** A board that is crowned across its face. */
function crownedFace<D extends string>(row: Row<D>) {
  const { y, right, left, face, back } = sides(row);
  const edge = mix(0.68, back, face);
  const shoulder = mix(0.93, back, face);
  return Sketch.section<D>(y, [
    { point: [left, back], corner: true },
    { point: [right, back], corner: true },
    { point: [right, edge], corner: true },
    { point: [scaled(0.5, right), shoulder] },
    { point: [0, face] },
    { point: [scaled(0.5, left), shoulder] },
    { point: [left, edge], corner: true },
  ]);
}

/** A box open at its face, in which the strings run to their pegs. */
function trough<D extends string>(row: Row<D>) {
  const { y, right, left, face, back } = sides(row);
  const floor = mix(0.28, back, face);
  const corner = (across: IDetailForm.Length<D>, out: IDetailForm.Length<D>) =>
    ({ point: [across, out] as const, corner: true });
  const inside = (side: IDetailForm.Length<D>) => scaled(0.62, side);
  return Sketch.section<D>(y, [
    corner(right, mix(0.12, back, face)), corner(right, face), corner(inside(right), face), corner(inside(right), floor),
    corner(inside(left), floor), corner(inside(left), face), corner(left, face), corner(left, mix(0.12, back, face)),
    corner(scaled(0.8, left), back), corner(scaled(0.8, right), back),
  ]);
}
