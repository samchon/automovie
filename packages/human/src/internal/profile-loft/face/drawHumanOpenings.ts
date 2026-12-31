import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../../model";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { matchHumanSides } from "../matchHumanSides";
import { nameHumanRightParts } from "../nameHumanRightParts";
import { HUMAN_EAR_FACTORIES } from "./HUMAN_EAR_FACTORIES";
import type { IHumanEar } from "./IHumanEar";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanNostrilSketch } from "./IHumanNostrilSketch";
import { alignHumanNostril } from "./alignHumanNostril";
import { applyHumanEarPlate } from "./applyHumanEarPlate";
import { drawHumanEar } from "./drawHumanEar";
import { drawHumanEyePocket } from "./drawHumanEyePocket";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { drawHumanNose } from "./drawHumanNose";
import { drawHumanNostril } from "./drawHumanNostril";
import { fitsHumanOpening } from "./fitsHumanOpening";
import { humanEarFactory } from "./humanEarFactory";
import type { layHumanFace } from "./layHumanFace";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";
import { prepareHumanLidCurves } from "./prepareHumanLidCurves";
import { shapeHumanEar } from "./shapeHumanEar";

/** Complete the head sketch with its paired parts, nose, lips and cuts in drawing order. */
export function drawHumanOpenings(
  drawn: IHumanSkinSketch, { head, lids, mouth }: ReturnType<typeof layHumanFace>, identity: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[], forms?: Pick<IHumanSkinForms, "ear">,
  ears?: IAutoMovieHumanParts["ears"], factories?: IAutoMovieHumanPartFactories,
  accuracy: number = HUMAN_SKIN_ACCURACY, features?: ReturnType<typeof prepareHumanFeatures>,
): Readonly<Record<string, IHumanSkinSketch>> {
  const { earPair } = identity;
  const precision = Math.min(1, accuracy / HUMAN_SKIN_ACCURACY);
  type Plate = Readonly<Record<"ear" | "earHollow", IHumanSkinSketch>>;
  const drawEar = (
    side: "left" | "right",
  ): Plate => {
    const selection = ears?.[side] ??
      { factory: "anatomical", revision: HUMAN_EAR_FACTORIES.anatomical!.revision };
    const builder = humanEarFactory(selection.factory, factories);
    const measurements = earPair[side];
    let supplied: boolean = !Object.hasOwn(HUMAN_EAR_FACTORIES, selection.factory) ||
      selection.plate !== undefined || selection.reach !== undefined;
    const source: string = `${selection.factory}@${selection.revision} on the ${side} ear`;
    const report = (note: IAutoMovieConstructionDiagnostic): void => {
      const node: string = side === "right" ? note.node + ".right" : note.node;
      notes.push({ ...note, node, detail: supplied ? `${source}. ${note.detail}` : note.detail });
    };
    const measured = (): IHumanEar => shapeHumanEar(head, measurements, forms?.ear, undefined, undefined, report, precision);
    let original: IHumanEar | undefined;
    let editable: IHumanEar | undefined;
    let plate = selection.plate;
    let knots: number | undefined = selection.reach?.length;
    const unavailable = (reason: string): IHumanEar => {
      report({
        node: "ear", contract: "requested ear profile",
        detail: `${supplied ? "" : source + ". "}Could not draw the ear. ${reason} Kept the measured profile.`,
      });
      supplied = false;
      plate = undefined;
      knots = undefined;
      return original ?? measured();
    };
    const prepare = (): IHumanEar => {
      if (!builder || builder.revision !== selection.revision)
        return unavailable(builder ? `The registered revision is ${builder.revision}.` : "No matching builder is registered.");
      let measuring: boolean = false;
      try {
        return builder.prepare({
          side, measurements, selection, accuracyMm: 1000 * accuracy, tragion: head.tragion, skull: head.side,
          anatomical: (outline) => {
            // An authored radial law executes inside shapeHumanEar.
            // Its failure belongs to this selection, even if the builder
            // delegates all the remaining curves to the measured ear.
            if (outline || knots !== undefined)
              return shapeHumanEar(head, measurements, forms?.ear, outline, knots, report, precision);
            measuring = true;
            original ??= measured();
            const profile: IHumanEar = original;
            measuring = false;
            // A selected builder may edit its plate in place and fail
            // while tracing it later. Keep the measured fallback intact.
            if (!supplied) return profile;
            editable ??= { ...profile, middle: [...profile.middle] };
            return editable;
          },
          report,
        });
      } catch (error) {
        if (!supplied || measuring || !(error instanceof RangeError)) throw error;
        return unavailable(`Profile preparation failed. ${error.message}`);
      }
    };
    const draw = (profile: IHumanEar): Plate => {
      const ear: IHumanEar = plate ? applyHumanEarPlate(profile, plate) : profile;
      if (supplied) {
        // The assembler reflects the right occurrence once. Both source
        // plates therefore start at tragion with back cross up pointing out.
        const origin = ear.place([0, 0, 0]);
        const gap: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(origin, head.tragion));
        if (!(gap <= 1000 * accuracy))
          throw new RangeError(`The plate origin misses tragion by ${gap} mm.`);
        const span: number = ear.helix;
        if (!(span > 0 && span < Infinity && ear.wide > 0 && ear.wide < Infinity))
          throw new RangeError("The plate and helix must both have positive breadth.");
        const back = AutoMovieGeometrySolidVector.sub(ear.place([span, 0, 0]), origin);
        const up = AutoMovieGeometrySolidVector.sub(ear.place([0, span, 0]), origin);
        const out = AutoMovieGeometrySolidVector.sub(ear.place([0, 0, span]), origin);
        const orientation = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(back, up), out);
        if (!(orientation > 0 && orientation < Infinity && out[0] > 0))
          throw new RangeError("Keep the back, up and outward axes in the left ear frame at tragion.");
      }
      return drawHumanEar(ear, knots, report, supplied, forms?.ear, measurements.breadth / 2, "plate");
    };
    const trace = (profile: IHumanEar): Plate => {
      if (!supplied) return draw(profile);
      // A replacement may supply a function for each contour. Its first
      // invalid section may only become known while tracing the helix.
      try {
        const pair = draw(profile);
        for (const [name, sketch] of Object.entries(pair)) {
          // Bound distances from the attachment before projections
          // and products of coordinates can overflow in the loft.
          const reach = (point: typeof head.tragion): boolean =>
            AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, head.tragion)) < Infinity;
          if (sketch.detail > 0 && sketch.detail < Infinity && sketch.start && sketch.end &&
            reach(sketch.start) && reach(sketch.end) &&
            sketch.rows.every((row) => row.every(reach))) continue;
          throw new RangeError(`The ${name} loft has an invalid pole, section or detail.`);
        }
        return pair;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return draw(unavailable(`Tracing the plate and its cuts failed. ${error.message}`));
      }
    };
    return trace(prepare());
  };
  const pocket = (own: IHumanLidOpening, side: "left" | "right") => {
    let original: IHumanSkinSketch | undefined;
    const anatomical = (): IHumanSkinSketch => {
      original ??= drawHumanEyePocket(own);
      return original;
    };
    const cut = features?.draw("socket", side, own, anatomical,
      (part, reject) => fitsHumanOpening(part, own.eye, [0, 0, 1], -1, undefined, reject, 1000 * accuracy)) ?? anatomical();
    // The first two courses lie behind the equator. Posterior edits
    // cannot change the exposed margin or its attachment to the cheek.
    const measured = anatomical();
    const changed = cut !== measured && (!matchHumanSides(cut.end, measured.end, "authored") ||
      (cut.rows !== measured.rows && !matchHumanSides(cut.rows.slice(2), measured.rows.slice(2), "authored")));
    return { cut: { ...cut, socketCentre: own.eye }, wall: changed ? cut : undefined };
  };
  const nostril = (side: "left" | "right") => {
    let original: IHumanSkinSketch | undefined;
    const anatomical = (): IHumanSkinSketch => {
      original ??= drawHumanNostril(head.nose, "pocket");
      return original;
    };
    let outer = head.nose.nostril.outer;
    let profile = head.nose.nostril.profile;
    let basalColumns: readonly number[] | undefined;
    const cut: IHumanSkinSketch = features!.draw("nostril", side, head, anatomical, (
      part, reject, report,
    ) => {
      const { nostril: { left, ahead, tilt, rear }, out, place } = head.nose;
      const centre = place(left, ahead, tilt * (ahead - rear));
      if (!fitsHumanOpening(part, centre, [0, -out[1], -out[2]], 1, tilt, reject, 1000 * accuracy))
        return false;
      // The medial clearance belongs to the full passage, including
      // its blind end. A valid mouth alone can hide a communicating
      // tunnel where a replacement bends toward the opposite side.
      if (part.start![0] <= 0 || part.end![0] <= 0 ||
        part.rows.some((row) => row.some(([x]) => x <= 0)))
        return reject("The passage crosses the septal plane. Keep the entire cutter on its own side.");
      // A change at the dome must not reshape the wing. Only the
      // opening itself constrains the free blade, in left coordinates.
      const rim = part.rows[1]!;
      const measured = original?.rows[1];
      if (rim !== measured) {
        if (rim.some(([x]) => x >= head.nose.half))
          return reject(`The rim leaves no wing inside the measured half breadth of ${head.nose.half} mm.`);
        const nominal = measured !== undefined && rim.length === measured.length && rim.every(([x, y, z], i) => {
          const point = measured[i]!;
          return x === point[0] && y === point[1] && z === point[2];
        });
        if (!nominal) {
          // Resolve the local boundary while the selection still owns
          // its findings. A failed attachment must leave the measured
          // wing and the independent passage on the other side intact.
          const outline = rim.map(([x, y, z]): AutoMovieVector2Tuple => [
            (y - centre[1]) * out[2] - (z - centre[2]) * out[1], x - left,
          ]);
          const columns = alignHumanNostril(outline, head.nose.nostril.profile, (ray, advance) => report({
            node: "nostril",
            contract: "successive basal rays advance along the same aperture",
            detail: `Ray ${ray} advances by ${advance} source columns, expected more than zero. Retained the ordered perimeter.`,
          }));
          outer = rim.reduce((edge, [x]) => Math.max(edge, x), 0);
          profile = outline;
          basalColumns = columns;
        }
      }
      return true;
    });
    const passage: IHumanNostrilSketch = {
      ...cut, half: head.nose.half, ...(basalColumns && { basalColumns }),
    };
    return { cut: passage, outer, profile };
  };
  const eyes = () => {
    const [left, right] = lids;
    const first = pocket(left, "left");
    const second = right || features?.has("socket") ? pocket(right ?? left, "right") : undefined;
    // The openings may share their measured curves while only one
    // orbital cut changes. In that case the other lid stays anatomical.
    const separate = right !== undefined ||
      (second !== undefined && !matchHumanSides(first.wall, second.wall, "authored"));
    const curves = prepareHumanLidCurves(separate);
    const draw = (opening: IHumanLidOpening, node: string, socket?: IHumanSkinSketch) => ({
      ...drawHumanLids(head, opening, curves, notes, node, socket), half: opening.half[0],
    });
    return {
      lids: draw(left, "lids", first.wall), globe: first.cut,
      ...(separate && { "lids.right": draw(right ?? left, "lids.right", second?.wall) }),
      ...(second && { "globe.right": second.cut }),
    };
  };
  const oral = () => {
    const lips = drawHumanLips(head, mouth, (0.4 / 25) * mouth.half, (note) => notes.push(note));
    return { lips, lipSlit: drawHumanLipSlit(mouth, identity.face.mouth.dentition?.upperLipThickness, lips) };
  };
  const bridge = identity.bridgeBreadth === undefined ? undefined : {
    breadth: identity.bridgeBreadth,
    missed: (detail: string): void => {
      notes.push({ node: "nose", contract: "bridgeBreadth", detail: `Requested ${identity.bridgeBreadth} mm. ${detail}` });
    },
  };
  return {
    head: drawn,
    ...drawEar("left"),
    ...(sameContour(ears?.left, ears?.right) && matchHumanSides(earPair.left, earPair.right, "authored")
      ? {} : nameHumanRightParts(drawEar("right"))),
    ...eyes(),
    ...(features?.has("nostril")
      ? drawHumanNose(head.nose, () => ({ left: nostril("left"), right: nostril("right") }), bridge, "course")
      : { ...drawHumanNose(head.nose, undefined, bridge, "course"), nostril: drawHumanNostril(head.nose, "pocket") }),
    ...oral(),
  };
}

/** Factory controls are authored values. Even a submillimetre difference is intentional. */
function sameContour(
  left?: IAutoMovieHumanParts.IEar,
  right?: IAutoMovieHumanParts.IEar,
): boolean {
  // A supplied builder reads the side even when both declarations are equal.
  if (left && !Object.hasOwn(HUMAN_EAR_FACTORIES, left.factory)) return false;
  if (left === right) return true;
  if (left?.plate || right?.plate) return false;
  if (!left || !right) {
    const one = left ?? right;
    return one?.factory === "anatomical" && one.revision === HUMAN_EAR_FACTORIES.anatomical!.revision && !one.reach;
  }
  if (left?.factory !== right?.factory || left?.revision !== right?.revision)
    return false;
  const a = left?.reach;
  const b = right?.reach;
  return a === b || (a !== undefined && b !== undefined &&
    a.length === b.length && a.every((value, i) => Object.is(value, b[i])));
}
