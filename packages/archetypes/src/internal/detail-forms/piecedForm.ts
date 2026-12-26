import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

const ORIGIN: IDetailForm.IPiece["size"] = [0, 0, 0];

/** Several closed bodies that show one part together. */
export function piecedForm(...pieces: readonly IDetailForm.IPiece[]): IDetailForm.Dress {
  return <D extends string>(cell: IDetailForm.ICell<D>): IDetailForm.Form<D> => {
    const measure = (value: IDetailForm.Measure, own: IDetailForm.Length<D>) =>
      typeof value === "number"
        ? scaled(value, own)
        : sum(scaled(value[0], own), scaled(value[1], cell.size.x));
    const triple = ([x, y, z]: IDetailForm.IPiece["size"]) => ({
      x: measure(x, cell.size.x),
      y: measure(y, cell.size.y),
      z: measure(z, cell.size.z),
    });
    const { middle = 0 } = cell;
    const bodies: IDetailForm.Body<D>[] = [];
    for (const { dress, size, at = ORIGIN, turn, round } of pieces) {
      // A piece as wide as the cell keeps its bore.
      const bore = size[0] === 1 && cell.bore !== undefined ? { bore: cell.bore } : {};
      const form = dress<D>({ size: triple(size), ...bore }) as IDetailForm.Body<D>["form"];
      const place = triple(at);
      if (round === undefined) {
        bodies.push({ form, offset: { ...place, y: sum(middle, place.y) }, ...(turn && { turn }) });
        continue;
      }
      const [count, phase = 0] = round;
      for (let index = 0; index < count; ++index)
        bodies.push({
          form,
          offset: { y: middle },
          turn: { ...turn, y: (turn?.y ?? 0) + (360 * (index + phase)) / count },
          reach: place,
        });
    }
    return { type: "group", bodies };
  };
}
