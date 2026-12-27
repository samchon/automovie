import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { grooves } from "../detail-forms/grooves";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A sawn bar whose long edges are planed round and whose ends are broken. */
const timber = (
  axis: IDetailForm.Axis,
  across: IDetailForm.Axis,
): IDetailForm.Dress =>
  edgedForm(axis, across, 0.14, [
    [0, 0.1],
    [0, 0, 0.1],
    [1, 0, -0.1],
    [1, 0.1],
  ]);

/** A round bar whose two rims are broken. */
const rod = (axis: IDetailForm.Axis): IDetailForm.Dress =>
  carvedForm(axis, [
    [0, 0.8, 0.8],
    [0.02, 1, 1],
    [0.98, 1, 1],
    [1, 0.8, 0.8],
  ]);

/** Parts that hand props and worn things have in common. Design choices. */
export const PROP_DRESSES = {
  /** A pole on a rubber ferrule, told from its foot. */
  ferruledPole: turnedForm([
    [1.3, 0], [1.5, 0, 0.2], [1.5, 0, 0.7], [1.3, 0, 1.2], [1.25, 0, 3.3], [1.1, 0, 3.6], [1, 0, 3.6], [1, 1],
  ]),

  /** The same foot under a thin tube that slides in the wide one above its lock ring. */
  telescopicPole: turnedForm([
    [1.3, 0], [1.5, 0, 0.2], [1.5, 0, 0.7], [1.3, 0, 1.2], [1.25, 0, 3.3], [1.1, 0, 3.6], [0.84, 0, 3.6],
    [0.84, 0.36], [1.14, 0.36], [1.2, 0.364], [1.2, 0.392], [1.14, 0.396], [1, 0.396], [1, 1],
  ]),

  /** The contoured grip as a sleeve on a tube. */
  gripSleeve: ringForm([
    [0.6, 0], [1, 0.02], [1, 0.07], [0.45, 0.13], [0.6, 0.3], [0.75, 0.5], [0.6, 0.7], [0.45, 0.87],
    [1, 0.93], [1, 0.98], [0.6, 1], [0, 1], [0, 0],
  ]),

  /** A grip with rubber rings round it, thicker at both of its ends. */
  ringedGrip: turnedForm([
    [0.82, 0], [1, 0, 0.18], [1, 0.06], ...grooves(0.09, 0.91, 9, 0.88, 0.95), [1, 0.94], [1, 1, -0.18], [0.82, 1],
  ]),

  /** A push button, domed at its upper end. */
  button: turnedForm([[1, 0], [1, 0.7], [0.96, 0.84], [0.84, 0.94], [0.6, 1]]),

  /** A castor or a frame's small wheel on its pin: hub, sunk web and a rounded tread. */
  castor: ringForm([
    [0, 0], [0.22, 0], [0.26, 0.24], [0.68, 0.24], [0.72, 0.06], [0.86, 0], [0.96, 0.1], [1, 0.3], [1, 0.7],
    [0.96, 0.9], [0.86, 1], [0.72, 0.94], [0.68, 0.76], [0.26, 0.76], [0.22, 1], [0, 1],
  ]),

  /** The same wheel without a bore. */
  wheel: turnedForm([
    [0, 0.1], [0.18, 0.1], [0.24, 0], [0.32, 0], [0.36, 0.24], [0.72, 0.24], [0.76, 0.06], [0.88, 0],
    [0.97, 0.1], [1, 0.3], [1, 0.7], [0.97, 0.9], [0.88, 1], [0.76, 0.94], [0.72, 0.76], [0.36, 0.76],
    [0.32, 1], [0.24, 1], [0.18, 0.9], [0, 0.9],
  ]),

  /** A bar with a turned ball at each end. */
  ballEnded: turnedForm([
    [0.4, 0], [1.05, 0, 0.35], [1.3, 0, 0.9], [1.05, 0, 1.45], [0.9, 0, 1.6], [1, 0, 1.8],
    [1, 1, -1.8], [0.9, 1, -1.6], [1.05, 1, -1.45], [1.3, 1, -0.9], [1.05, 1, -0.35], [0.4, 1],
  ]),

  timberX: timber("x", "y"),
  timberY: timber("y", "x"),
  timberZ: timber("z", "x"),

  rodX: rod("x"),
  rodZ: rod("z"),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
