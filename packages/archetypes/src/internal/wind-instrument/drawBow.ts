import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { turnedForm } from "../detail-forms/turnedForm";

const FERRULE: IDetailForm.Dress = turnedForm([
  [0.9, 0], [1, 0, 0.1], [1, 0.3], [0.92, 0.36], [0.92, 0.64], [1, 0.7], [1, 1, -0.1], [0.9, 1],
]);
const NIPPLE: IDetailForm.Dress = turnedForm([[1, 0], [1, 0.25], [0.7, 0.35], [0.7, 0.9], [0.55, 1]]);
const LEVER: IDetailForm.Dress = easedForm(0.2);

const FORWARD = { x: 0, y: 0, z: 1 } as const;
const BACKWARD = { x: 0, y: 0, z: -1 } as const;
const ACROSS = { x: 1, y: 0, z: 0 } as const;

/**
 * The bend of a tube from its own origin along `+Z` and round toward `+X`, as `bentTube`
 * declares it, with a ferrule where each straight run enters.
 */
export function drawBow<D extends string>(bow: {
  id: string;
  radius: IDetailForm.Length<D>;
  tube: IDetailForm.Length<D>;
  /** Whether it comes back beside itself, else it ends across. */
  half: boolean;
  ferrules?: boolean;
  /** Whether a lever closes a nipple that lets the water out, near its far end. */
  drain?: boolean;
}): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D> {
  const { id, radius, tube, half, ferrules, drain } = bow;
  // Each straight run enters the bend a little way.
  const entry = scaled<D>(0.5, tube);
  const end = sum<D>(radius, entry);
  const form = Sketch.tube<D>({
    start: { x: 0, y: 0, z: scaled(-1, entry) },
    runs: half
      ? [
          { toward: FORWARD, length: end },
          { toward: ACROSS, length: scaled(2, radius) },
          { toward: BACKWARD, length: end },
        ]
      : [{ toward: FORWARD, length: end }, { toward: ACROSS, length: end }],
    radius: tube,
    setback: scaled(0.9, radius),
  });
  const round = (across: number, along: number): IDetailForm.ICell<D> =>
    ({ size: { x: scaled(across, tube), y: scaled(along, tube), z: scaled(across, tube) } });
  const ferrule = FERRULE<D>(round(2.3, 1.6)) as IDetailForm.Body<D>["form"];
  const low = (out: number): IDetailForm.Length<D> => sum(scaled(1.95, radius), scaled(out, tube));
  return {
    part: id,
    form: Sketch.group<D>([
      ...form.bodies,
      ...(ferrules ? [{ form: ferrule, turn: { x: 90 } }] : []),
      ...(ferrules && half ? [{ form: ferrule, offset: { x: scaled(2, radius) }, turn: { x: 90 } }] : []),
      ...(drain
        ? [
            {
              form: NIPPLE<D>(round(0.9, 0.9)) as IDetailForm.Body<D>["form"],
              offset: { x: low(1.3), z: scaled(0.3, radius) },
              turn: { z: -90 },
            },
            {
              form: LEVER<D>({
                size: { x: scaled(0.2, tube), y: scaled(0.7, tube), z: scaled(1.6, radius) },
              }) as IDetailForm.Body<D>["form"],
              offset: { x: low(1.85), z: scaled(-0.3, radius) },
            },
          ]
        : []),
    ]),
  };
}
