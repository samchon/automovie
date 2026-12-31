import type {
  AutoMovieBodySide,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../../model";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_FOOT_FORM } from "./HUMAN_FOOT_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import { HUMAN_SECTION_PARTS } from "./HUMAN_SECTION_PARTS";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { humanSectionFactory } from "./humanSectionFactory";

const DEFAULTS = {
  arm: HUMAN_ARM_FORM,
  leg: HUMAN_LEG_FORM,
  trunk: HUMAN_TRUNK_FORM,
  palm: HUMAN_PALM_FORM,
  foot: HUMAN_FOOT_FORM,
  fingers: HUMAN_FINGER_FORMS,
  toes: HUMAN_TOE_FORMS,
} as const;

/**
 * Draw each selected set of cross sections once before fitting joint girths.
 * Adjacent sets have disjoint addresses in the same ordered station list.
 * Only the shared fitter may move a station, connect a web or cap a limb.
 *
 * @param trunk Record where each central selection starts its findings when
 *   laying the head, or replay those findings when drawing the same body.
 */
export function prepareHumanSections(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  measurements: IAutoMovieHumanBodyMeasures,
  forms: IHumanSkinForms | undefined,
  sections: readonly IAutoMovieHumanParts.ISection[],
  factories: IAutoMovieHumanPartFactories | undefined,
  accuracyMm: number,
  notes: IAutoMovieConstructionDiagnostic[],
  trunk?: { readonly record: number[] } | {
    readonly replay: {
      readonly sectionStarts: readonly number[];
      readonly sectionNotes: readonly IAutoMovieConstructionDiagnostic[];
    };
  },
): { readonly left: IHumanSkinForms; readonly right?: IHumanSkinForms } {
  const sides = { left: forms ?? {}, right: forms ?? {} };
  let separate: boolean = false;
  let central: number = 0;
  for (const selection of sections) {
    const { region } = selection;
    const owner = HUMAN_SECTION_PARTS[region];
    if (owner === "trunk" && trunk) {
      // The head layout already carries the fitted trunk. Only the other
      // parts still need forms here. Replay each selection at its original
      // position, including empty ranges for unchanged anatomical sections.
      if ("replay" in trunk) {
        const { sectionStarts, sectionNotes } = trunk.replay;
        const start = sectionStarts[central++]!;
        const end = sectionStarts[central] ?? sectionNotes.length;
        for (let i = start; i < end; ++i) notes.push(sectionNotes[i]!);
        continue;
      }
      trunk.record.push(notes.length);
    }
    const targets: readonly (AutoMovieBodySide | undefined)[] = owner === "trunk"
      ? [undefined]
      : selection.side
        ? [selection.side]
        : ["left", "right"];
    const builder = humanSectionFactory(selection.factory, factories);
    // The admitted anatomical builder returns its measured input unchanged.
    // Custom forms may contain empty or damaged regions and still need validation.
    if (!forms && selection.factory === "anatomical" && selection.revision === builder?.revision) continue;
    for (const side of targets) {
      const node = region + (side === "right" ? ".right" : "");
      const refuse = (reason: string): void => {
        const source = `${selection.factory}@${selection.revision} on ${side ? side + " " : ""}${region}`;
        notes.push({
          node, contract: "ordered section joins",
          detail: `${source}. ${reason} Kept the measured sections.`,
        });
      };
      if (!builder || builder.revision !== selection.revision) {
        refuse(builder ? `The installed revision is ${builder.revision}.` : "No section builder is installed.");
        continue;
      }
      const source: IHumanSkinForms = sides[side ?? "left"];
      const digits = owner === "fingers" || owner === "toes"
        ? (source[owner] ?? DEFAULTS[owner])
        : undefined;
      const form = owner === "fingers" || owner === "toes"
        ? digits![region]!.skin
        : (source[owner] ?? DEFAULTS[owner]);
      const stations = form.stations.filter((station) =>
        belongs(region, station),
      );
      const input = stations.map(({ place, ratio, square, side, front }) =>
        Object.freeze({ place, ratio, square, side, front }),
      );
      let result: ReturnType<typeof builder.prepare>;
      try {
        result = builder.prepare({
          selection, side, measurements, joints, accuracyMm, stations: Object.freeze(input),
        });
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        refuse(`Section preparation failed. ${error.message}`);
        continue;
      }
      for (const note of result.notes ?? []) notes.push({ ...note, node });
      const rows = result.stations;
      if (!rows || rows.length !== input.length || !rows.length || !input.every((
        row,
        i,
      ) => {
        const next = rows[i];
        if (!next) return false;
        // The superellipse exponent is positive only below the box diagonal.
        // Both normalized semi-axes must survive the split of their sum.
        const across: number = 2 / (1 + next.ratio);
        const deep: number = 2 * (next.ratio / (1 + next.ratio));
        // The translated endpoints must still define two ordered diameters
        // in mean radii before any spline uses this section.
        return row.place === next.place && next.ratio > 0 && across < 2 && deep < 2 &&
          next.side - across < next.side + across && next.front - deep < next.front + deep &&
          next.square > -1 && 1 + next.square < Math.SQRT2 &&
          (owner !== "trunk" || row.side === next.side);
      })) {
        refuse("Preserve every station address, positive axes and the trunk midline.");
        continue;
      }
      const changes = new Map<IHumanLimbForm.IStation, IHumanLimbForm.IStation>();
      for (const [i, row] of rows.entries()) {
        const current = stations[i]!;
        const { ratio, square, side, front } = row;
        if (
          ratio === current.ratio &&
          square === current.square &&
          side === current.side &&
          front === current.front
        )
          continue;
        changes.set(current, { ...current, ratio, square, side, front });
      }
      if (!changes.size) continue;
      const edited = {
        ...form,
        stations: form.stations.map((row) => changes.get(row) ?? row),
      };
      if (!side) {
        sides.left = { ...sides.left, trunk: edited };
        sides.right = { ...sides.right, trunk: edited };
      } else {
        separate = true;
        const drawing = digits
          ? { ...digits, [region]: { ...digits[region]!, skin: edited } }
          : edited;
        sides[side] = { ...source, [owner]: drawing };
      }
    }
  }
  return separate ? sides : { left: sides.left };
}

/** A tape owns the same region even when the person's proportions move it. */
function belongs(
  region: IAutoMovieHumanParts.Region,
  { girth }: IHumanLimbForm.IStation,
): boolean {
  switch (HUMAN_SECTION_PARTS[region]) {
    case "trunk":
      return region === (girth.hipCircumference !== undefined ? "pelvis"
        : girth.waistCircumference !== undefined ? "trunk"
          : girth.neckCircumference !== undefined ? "neck" : "chest");
    case "arm":
      return region === (girth.forearmCircumference !== undefined || girth.wristCircumference !== undefined
        ? "lowerArm" : "upperArm");
    case "leg":
      return region === (girth.calfCircumference !== undefined || girth.ankleCircumference !== undefined
        ? "lowerLeg" : "upperLeg");
    case "palm":
    case "foot":
    case "fingers":
    case "toes":
      return true;
  }
}
