import type { IDetailForm } from "../detail-forms/IDetailForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** Forms of a field gun that its dress does not give by name. */
export const FIELD_GUN_FORMS = {
  /** The knob behind the breech from its end to the base ring. */
  cascabel: turnedForm([
    [0, 0],
    [0.3, 0.02],
    [0.62, 0.12],
    [0.78, 0.28],
    [0.8, 0.4],
    [0.64, 0.56],
    [0.42, 0.64],
    [0.44, 0.7],
    [0.76, 0.76],
    [0.94, 0.84],
    [1, 1],
    [0, 1],
  ]),

  /** A beam with chamfers that stop short of both of its ends. */
  stock: edgedForm("z", "y", 0.02, [
    [0, 0],
    [0.06, 0],
    [0.08, 0.03],
    [0.92, 0.03],
    [0.94, 0],
    [1, 0],
  ]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
