import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDoubleScull } from "../../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { alike } from "../mechanism/alike";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { passedOn } from "../mechanism/passedOn";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { declareScullShellPart } from "./declareScullShellPart";
import { levelOars } from "./levelOars";
import { oarMembers } from "./oarMembers";

/** Declare a rigged racing shell for two on its waterline, with its bow toward `+Z`. */
export function declareDoubleScullPart(
  params: AutoMovieArchetypeDoubleScull.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build, drawings, ...stated } = params;
  const form: AutoMovieArchetypeDoubleScull.IBuild = { ...AutoMovieArchetypeDoubleScull.BUILD, ...build };
  const { rigger } = form;
  const size = sized<AutoMovieArchetypeDoubleScull.Dimension>(
    { ...AutoMovieArchetypeDoubleScull.REFERENCE, ...middled(AutoMovieArchetypeDoubleScull.BANDS) },
    stated,
  );
  const sculls: PartMeasure = times(4, size.oarMass);
  // Of the whole, the shell weighs what the sculls do not.
  const shellKg: PartMeasure =
    stated.mass === undefined ? size.hullMass : minus(stated.mass, sculls);
  const shell: IAutoMoviePartAssembly = declareScullShellPart(form, size, shellKg, drawings);
  const low: PartMeasure = plus(size.seatHeight, size.workHeight);
  const members: Record<string, IPartMember> = {};
  const pairs: (readonly [string, string])[] = [];
  for (const [station, at] of [
    ["bow", size.bowAhead],
    ["stroke", times(-1, size.strokeAstern)],
  ] as const) {
    const names = (side: AutoMovieArchetypeDoubleScull.Side) => ({
      sweep: `${station}${side}Sweep`,
      dip: `${station}${side}Dip`,
      feather: `${station}${side}Feather`,
      grip: `${station}${side}Grip`,
      tip: `${station}${side}Tip`,
    });
    // The rower faces aft, so the left scull reaches toward -X.
    for (const [side, sign] of [["Left", -1], ["Right", 1]] as const)
      Object.assign(
        members,
        oarMembers({
          names: names(side),
          side: sign,
          pivot: [
            product(times(0.5, sign), size.span),
            sign < 0 ? plus(low, size.workStep) : low,
            minus(at, size.lockAstern),
          ],
          size,
          lock: { bar: rigger.lock, shank: rigger.shank, rise: rigger.under, closed: true },
          // The right scull rests level, and the left handle crosses over the right one.
          rest: sign > 0 ? 0 : { dimension: "scullRest" },
          dip: [times(-1, size.oarLower), size.oarRaise],
          material: "epoxyGlassFibre",
          ...BY_VOLUME,
        }),
      );
    const left = names("Left");
    const right = names("Right");
    for (const key of Object.keys(left) as (keyof typeof left)[])
      pairs.push([left[key], right[key]]);
  }
  const scull = declareMechanismPart({
    members: { body: {}, ...members },
    fixtures: {
      shell: {
        part: shell,
        by: { at: [0, 0, 0] },
        sites: alike(shell.sites),
        ports: alike(shell.sites),
        controls: alike(shell.controls),
      },
    },
    // Both the locks and the overlapping handles must rest at equal heights.
    pairs,
    totalKg: plus(shellKg, sculls),
    drawings,
  });
  return passedOn(levelOars(scull, size.workStep, size.handleStep), {
    bindings: {
      crossingRise: minus(size.handleStep, size.workStep),
      halfSpan: times(0.5, size.span),
    },
    draw: {
      family: "scullHandles",
      units: { crossingRise: "m", halfSpan: "m", scullRest: "degrees" },
      laws: { scullRest: { type: "inclination", rise: "crossingRise", run: "halfSpan" } },
    },
  });
}
