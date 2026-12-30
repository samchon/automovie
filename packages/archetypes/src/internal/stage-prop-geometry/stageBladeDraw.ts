import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { STAGE_BLADE_LAWS } from "./STAGE_BLADE_LAWS";
import { STAGE_BLADE_PART_LAWS } from "./STAGE_BLADE_PART_LAWS";
import { STAGE_BLADE_UNITS } from "./STAGE_BLADE_UNITS";

type Dimension = AutoMovieArchetypeStageBladeProp.Dimension;

/** What every blade needs of its sizes. */
const EVERY: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { shoulder: 1, gripLength: -1, guardThickness: -1 },
    minimum: 0,
    reason: "The blade begins to narrow above its guard.",
  },
  {
    terms: { length: 1, shoulder: -1, tipDiameter: -0.5 },
    minimum: 0,
    reason: "The blade begins to narrow below its cap.",
  },
];

/** A guard that hangs round the fingers. */
const BELL: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { gripLength: 1, guardDepth: -1 },
    minimum: 0,
    reason: "The bell hangs within the handle's length.",
  },
  {
    terms: { guardWidth: 0.5, guardThickness: -1, gripDiameter: -0.5 },
    minimum: 0,
    reason: "The bell opens round the handle.",
  },
];

const EDGE: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { edgeStart: 1, gripLength: -1, guardThickness: -1 },
    minimum: 0,
    reason: "The striking part begins above the guard.",
  },
  {
    terms: { shoulder: 1, edgeStart: -1 },
    minimum: 0,
    reason: "The striking part begins below the blade's shoulder.",
  },
];

/** The hand fits between the handle and the bow. */
const BOW: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { bowReach: 1, guardThickness: -0.5, gripDiameter: -0.5 },
    minimum: 0,
    reason: "The knuckle bow stands off the handle.",
  },
];

/** Sizing laws and fit requirements shared by the standalone prop and its mounted form. */
export function stageBladeDraw(
  kind: AutoMovieArchetypeStageBladeProp.Kind,
  { guard, bow, binding, cuts }: AutoMovieArchetypeStageBladeProp.IForm,
) {
  const { edgeStart, ...sizes } = STAGE_BLADE_LAWS[kind];
  const laws = {
    ...sizes,
    ...(guard === "bell" ? STAGE_BLADE_PART_LAWS.bell : {}),
    ...(bow ? STAGE_BLADE_PART_LAWS.bow : {}),
    ...(binding ? STAGE_BLADE_PART_LAWS.binding : {}),
    ...(cuts || binding ? (edgeStart === undefined ? STAGE_BLADE_PART_LAWS.edge : { edgeStart }) : {}),
  };
  return {
    family: "stageBladeProp",
    units: STAGE_BLADE_UNITS,
    laws,
    limits: authoredLimits<Dimension>(STAGE_BLADE_UNITS, {
      length: "Length from the handle's end to the tip.",
      ...Object.fromEntries(
        Object.keys(laws).map((key) => [key, `The prop has a ${key}.`]),
      ),
    }),
    constraints: [
      ...EVERY,
      ...(guard === "bell" ? BELL : []),
      ...(cuts || binding ? EDGE : []),
      ...(bow ? BOW : []),
    ],
  };
}
