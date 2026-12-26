import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { crowned } from "../detail-forms/crowned";
import { framed } from "../detail-forms/framed";
import { pane } from "../detail-forms/pane";
import { BODY_DRESS } from "./BODY_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";

/** Two jaws that close on the cable along Z, with a bolt through each end and a guide roller. */
const clamp: IDetailForm.Dress = bodies(
  block([[-0.5, -0.06], [-0.3, 0.5], [-0.42, 0.42]], "z", 0.14),
  block([[0.06, 0.5], [-0.3, 0.5], [-0.42, 0.42]], "z", 0.14),
  block([[-0.4, 0.4], [-0.5, 0], [-0.3, 0.3]], "z", 0.1),
  block([[-0.2, 0.2], [-0.1, 0.3], [-0.5, 0.5]], "z", 0.08),
  ...[-0.28, 0, 0.28].map((z): ICellDress.IBody =>
    ({ stud: [[0.12, 0], [0.12, 1.08], [0.08, 1.12]], toward: "x", at: [[0, -0.56], 0.2, z] })),
);

/** A leaf of glass between two stiles and two rails, with a pull at its middle. */
const leaf: IDetailForm.Dress = bodies(
  block([[-0.2, 0.2], [-0.48, 0.48], [-0.48, 0.48]], "x"),
  ...[-1, 1].flatMap((side): ICellDress.IBody[] => {
    const edge = side > 0 ? [0.44, 0.5] as const : [-0.5, -0.44] as const;
    return [
      block([[-0.5, 0.5], [-0.5, 0.5], edge], "y"),
      block([[-0.46, 0.46], side > 0 ? [0.46, 0.5] : [-0.5, -0.42], [-0.49, 0.49]], "z"),
    ];
  }),
  block([[-0.4, 0.4], [-0.02, 0.01], [-0.46, 0.46]], "z"),
);

/** What each part of the cable car shows in high detail. */
export const CABLE_CAR_DRESS: readonly IDetailForm.Row[] = [
  [/^grip$/, clamp],
  [/^hangerBar$/, WHEEL_DRESS.bar],
  [/^roof$/, crowned("z", [-0.3, 0, 0.3])],
  [/^deck$/, BODY_DRESS.grooved],
  [/^post\d$/, BODY_DRESS.column],
  [/^(front|rear)Panel$/, framed("z", 0.08, true)],
  [/^(blind|beside\w+)Panel$/, framed("x", 0.08, true)],
  [/^(front|rear)Pane$/, pane("z")],
  [/^(blind|beside\w+)Pane$/, pane("x")],
  [/Leaf$/, leaf],
  [/Bench$/, BODY_DRESS.bench],
];
