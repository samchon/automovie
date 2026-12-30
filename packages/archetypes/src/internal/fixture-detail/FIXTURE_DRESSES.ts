import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { bodies } from "../detail-forms/bodies";
import { edgedForm } from "../detail-forms/edgedForm";
import { evenSpans } from "../detail-forms/evenSpans";
import { framed } from "../detail-forms/framed";
import { piecedForm } from "../detail-forms/piecedForm";
import { pocket } from "../detail-forms/pocket";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { ringForm } from "../detail-forms/ringForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { slab } from "../detail-forms/slab";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

const ALONG = [
  [0, 1],
  [1, 1],
] as const;

/** A key that is moulded with round corners and a dished edge, seen along the axis that it is pressed in. */
const keycap = (axis: "y" | "z"): IDetailForm.Dress =>
  edgedForm(axis, "x", 0.2, [
    [0, 0],
    [0.6, 0],
    [0.9, 0.02],
    [1, 0.07],
  ]);

/** A box whose edges are worked by one length, metres. */
const edged = (edge: number, cut?: true): IDetailForm.Dress =>
  ({
    type: "finish",
    bodies: [{ form: { type: "block", edge, ...(cut && { cut }) } }],
  });

/** Parts that fittings, appliances and openings of a building have in common. Design choices. */
export const FIXTURE_DRESSES = {
  /** A folded steel panel. */
  sheet: edged(0.002),
  /** Glazed ceramic or moulded plastic. */
  moulded: edged(0.006),
  /** Cast concrete with the fillets of its shuttering. */
  concrete: edged(0.008, true),
  /** A housing whose edges are rounded in proportion to it. */
  housing: roundedBox(0.2),

  keyUp: keycap("y"),
  keyFront: keycap("z"),
  /** A flat disc whose two rims are broken. */
  disc: turnedForm([[0.97, 0], [1, 0.2], [1, 0.75], [0.94, 1]]),
  /** A ledge along X with a trough for pens and chalk. */
  penLedge: slabForm("x", [
    [-1, -1], [1, -1], [1, -0.86], [0.1, -0.74], [0.1, 0.84], [1, 0.9], [1, 1], [-1, 1],
  ], ALONG),

  /** A leaf of glass in a frame. */
  glazed: framed("z", { wide: 1.8 }),
  /** A picture, a board or a sheet of glass within a slim frame. */
  bordered: framed("z", { wide: 1 }),

  /** A plate cut to an outline with both of its edges broken. */
  plate: workedEdge("z", [[0, 0.15], [0.15, 0], [0.85, 0], [1, 0.15]]),
  /** A deep front whose outer edge is broken. */
  front: workedEdge("z", [[0, 0], [0.96, 0], [1, 0.04]]),
  /** A moulding round an opening. */
  moulding: workedEdge("wall", [[0, 0], [0.7, 0], [0.85, 0.08], [1, 0.25]]),

  /** A wire shelf across Y. */
  rack: bodies(slab("y", [[-0.5, 0], [0.5, 0]],
    evenSpans(14, 0.82).map(([from, to]) => pocket(-0.5, 0.5, [scaled<never>(0.98, from), scaled<never>(0.98, to)], [-0.48, 0.48])))),

  /** The foot of a pull that is told from its bar to the face: `rose` with its lower end up. */
  roseOnFace: turnedForm([[0.76, 0], [0.76, 1, -0.8], [0.8, 1, -0.62], [1.35, 1, -0.5], [1.6, 1, -0.3], [1.6, 1]]),

  /** An upright in a flange that is screwed to the floor. */
  flangedPost: turnedForm([
    [1.5, 0], [1.5, 0, 0.2], [1.4, 0, 0.3], [1.1, 0, 0.35], [1, 0, 0.45], [1, 1],
  ]),

  /** A bar that is ribbed for a shoe or a hand all along. */
  ribbedBar: ribbedForm(12, [[0, 0], [0.3, 1], [0.7, 1]], [[0, 0.93, 1], [1, 0.93, 1]]),

  /** A selector whose face carries a mark up to its rim. */
  dial: ribbedForm(20, [[0, 0], [0.2, 1], [0.5, 1], [0.7, 0]], [
    [0, 0.98, 0.98], [0.15, 1, 1], [0.2, 0.94, 1], [0.88, 0.94, 1], [0.93, 0.98, 0.98], [1, 0.97, 0.97],
  ]),

  /** A mixer's body from its foot up: a base ring, the shaft and the turning cap. */
  mixer: turnedForm([
    [1, 0], [1, 0, 0.12], [0.92, 0, 0.2], [0.92, 1, -0.75], [0.87, 1, -0.7], [0.87, 1, -0.62], [0.96, 1, -0.56],
    [0.96, 1, -0.12], [0.86, 1],
  ]),
  /** A spout from the body to its tip, with the ring of the aerator. */
  spout: turnedForm([[0.93, 0], [0.93, 1, -1.5], [1, 1, -1.4], [1, 1, -0.2], [0.84, 1]]),

  /** A shower's head with its spray plate down. */
  rainHead: turnedForm([
    [0, 0.06], [0.88, 0.06], [0.9, 0], [0.97, 0], [1, 0.12], [1, 0.5], [0.94, 0.66], [0.42, 0.84], [0.3, 0.9], [0.3, 1],
  ]),
  /** A trap's cover: a rim round a sunk plate and a cap in the middle. */
  drain: turnedForm([[1, 0], [1, 0.8], [0.94, 1], [0.8, 1], [0.76, 0.6], [0.5, 0.6], [0.46, 0.9], [0, 0.9]]),

  /** The long side of a tub, with its rim rolled over along X. */
  rimX: slabForm("x", [
    [-1, -1], [0.94, -1], [0.985, -0.8], [1, -0.5], [1, 0.5], [0.985, 0.8], [0.94, 1], [-1, 1],
  ], ALONG),
  /** The end of a tub, with its rim rolled over along Z. */
  rimZ: slabForm("z", [
    [-1, -1], [1, -1], [1, 0.94], [0.8, 0.985], [0.5, 1], [-0.5, 1], [-0.8, 0.985], [-1, 0.94],
  ], ALONG),

  /** The rolled rim of a bowl and the foot ring under it. */
  bowl: ringForm([[0.5, 0], [0.97, 0], [1, 0.04], [0.97, 0.8], [1, 0.9], [1, 0.96], [0.9, 1], [0.1, 1], [0, 0.96], [0, 0]]),
  /** A cistern under a lid that stands over it all round. */
  cistern: piecedForm(
    { dress: roundedBox(0.08), size: [0.97, 0.91, 0.97], at: [0, -0.045, 0] },
    { dress: roundedBox(0.3), size: [1, 0.09, 1], at: [0, 0.455, 0] },
  ),

  /** The porthole of a washing machine from the drum out: a ring round a pane that bulges. */
  porthole: turnedForm([
    [0, 0], [0.96, 0], [1, 0.12], [1, 0.8], [0.96, 1], [0.76, 1], [0.7, 0.78], [0.4, 0.86], [0, 0.88],
  ]),

  /** A drum of sheet steel: a chime at both ends and two hoops for rolling. */
  steelDrum: turnedForm([
    [0, 0.02], [0.955, 0.02], [0.965, 0], [0.995, 0], [1, 0.006], [1, 0.016], [0.97, 0.024],
    [0.97, 0.32], [1, 0.332], [1, 0.342], [0.97, 0.354], [0.97, 0.646], [1, 0.658], [1, 0.668], [0.97, 0.68],
    [0.97, 0.976], [1, 0.984], [1, 0.994], [0.995, 1], [0.965, 1], [0.955, 0.98], [0, 0.98],
  ]),
  /** A keg: a rolled skirt at both ends of a body with two broad beads, and the well of its spear. */
  keg: turnedForm([
    [0, 0.07], [0.72, 0.07], [0.88, 0.05], [0.92, 0], [0.98, 0], [1, 0.015], [1, 0.06], [0.95, 0.09],
    [0.95, 0.3], [1, 0.34], [0.95, 0.38], [0.95, 0.62], [1, 0.66], [0.95, 0.7],
    [0.95, 0.91], [1, 0.94], [1, 0.985], [0.98, 1], [0.92, 1], [0.88, 0.95], [0.72, 0.93], [0.2, 0.93], [0.18, 0.95], [0, 0.95],
  ]),

  /** A hydrant from the pavement up: its flange, the barrel, the bolted joint and the bonnet. */
  hydrant: turnedForm([
    [1, 0], [1, 0.05], [0.86, 0.06], [0.84, 0.12], [0.84, 0.72], [0.98, 0.73], [0.98, 0.765], [0.94, 0.77],
    [0.98, 0.775], [0.98, 0.81], [0.88, 0.82], [0.82, 0.9], [0.66, 0.96], [0.4, 0.99], [0.4, 1],
  ]),
  /** An outlet from the axis out, under a cap with a nut. */
  outlet: turnedForm([
    [0.9, 0], [0.9, 1, -0.8], [1, 1, -0.75], [1, 1, -0.3], [0.94, 1, -0.24], [0.34, 1, -0.2], [0.32, 1],
  ]),
  /** The five-sided nut that a hydrant wrench turns. */
  pentagon: slabForm("y", [
    [0, 1], [-0.951, 0.309], [-0.588, -0.809], [0.588, -0.809], [0.951, 0.309],
  ], [[0, 1], [0.8, 1], [1, 0.88]]),

  /** The base of a column: a plinth, a round moulding and a hollow one. */
  columnBase: turnedForm([
    [1, 0], [1, 0.3], [0.94, 0.34], [0.96, 0.42], [0.96, 0.52], [0.9, 0.6], [0.84, 0.66], [0.78, 0.8], [0.76, 0.94], [0.8, 0.96], [0.8, 1],
  ]),
  /** A lantern: its seat, the glass and the roof with its vent. */
  lantern: turnedForm([
    [0.8, 0], [0.86, 0.04], [0.86, 0.1], [0.82, 0.12], [0.94, 0.66], [1, 0.67], [1, 0.72], [0.7, 0.86], [0.36, 0.92], [0.36, 0.96], [0.2, 1],
  ]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
