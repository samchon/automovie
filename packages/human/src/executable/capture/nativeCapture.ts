import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type { IAutoMovieHumanNativeFields, IAutoMovieMark } from "@automovie/interface";

import { humanFlexedKneeFrame } from "../../internal/kinematics/segment-frame/humanFlexedKneeFrame";
import { AutoMovieHumanF1 } from "../../internal/native-body/f1/AutoMovieHumanF1";
import { nativeHumanRig } from "./nativeHumanRig";
import type { IRegisteredHumanConstruction } from "../../internal/registered-construction/IRegisteredHumanConstruction";
import { HUMAN_REFERENCE_SAMPLING } from "../../internal/model/HUMAN_REFERENCE_SAMPLING";
import { AutoMovieHumanCaptureFigure } from "./AutoMovieHumanCaptureFigure";
import { markHumanConicInputs } from "./markHumanConicInputs";
import { sectionFigure } from "./registeredCaptureFigure";

/**
 * Use the authored conics as an editable specimen. Read the anatomical
 * controls and every section from the same length-adjusted placement.
 */
export function nativeCapture(
  person: string,
  edit: (reference: IAutoMovieHumanNativeFields) => IAutoMovieHumanNativeFields,
) {
  const bank = AutoMovieHumanF1.referenceNativeBank();
  const placed = AutoMovieHumanF1.nativeFrom(edit(bank.fields), bank);
  const declared = AutoMovieHumanF1.constructionFrom(placed);
  if (!declared.mouth) throw new Error("Missing oral anatomy for the native bind.");
  const mouth = declared.mouth.mouth;
  const rig = nativeHumanRig(placed, mouth);
  if (!rig.success) throw new Error(JSON.stringify(rig.errors));
  const { bind, skeleton } = rig.value;
  // The native chain has a measured pre-bend. Its flexion plane is
  // independent of the ankle line used to place the tibial section.
  const frames = new Map(placed.frames);
  frames.set("knee", humanFlexedKneeFrame(
    placed.point("thigh"), placed.point("calf"), placed.point("foot"),
  ));
  const members = placed.families.filter((family) => family !== placed.nostril)
    .map((family) => ({ family, mirrored: family !== placed.body.trunk && family !== placed.body.nose }));
  function marks(): IAutoMovieMark[] {
    const curves = markHumanConicInputs({ person, members });
    if (!curves.success) throw new Error(JSON.stringify(curves.errors));
    return [...curves.value, ...bind.map(({ id, stations }): IAutoMovieMark => ({
      path: `${person}/bind/${id}`, kind: "bind", label: "Anatomical bind",
      anchor: person, color: 0x1857bf, flagged: false,
      shape: {
        type: "polyline", closed: false,
        points: stations.flatMap(({ position: { x, y, z } }) => [z, y, -x]),
      },
    }))];
  }
  function construct(): IRegisteredHumanConstruction {
    const { chord, piecesChord } = HUMAN_REFERENCE_SAMPLING;
    const real = AutoMovieGeometryConstruction.realize(
      { name: person + ".body", root: declared.root, fills: declared.fills },
      { chord, sources: declared.sources, lofts: declared.lofts },
    );
    if (real.diagnostics.length) throw new Error(JSON.stringify(real.diagnostics));
    const eyePieces = AutoMovieHumanF1.eyePieces(placed, real.chains, piecesChord);
    const mouthPieces = AutoMovieHumanF1.mouthPieces(declared);
    for (const piece of [...eyePieces, ...mouthPieces])
      if (piece.diagnostics.length) throw new Error(JSON.stringify(piece.diagnostics));
    return {
      mesh: real.mesh, skeleton, bind, frames,
      options: {
        revision: person, eyePieces, mouthPieces, mouth,
        faceLandmarks: AutoMovieHumanF1.faceLandmarks(declared, placed),
        diagnostics: real.diagnostics,
      },
    };
  }
  function figure() {
    const { mesh, options } = construct();
    return AutoMovieHumanCaptureFigure.fromPieces(person, [
      { name: "body", ...mesh }, ...(options.eyePieces ?? []), ...(options.mouthPieces ?? []),
    ], marks());
  }
  function inputs() {
    const paths = marks();
    return sectionFigure(person, paths.filter((path) => path.kind === "bind"),
      paths.filter((path) => path.kind === "curve/section"), "left");
  }
  return { figure, inputs, construct };
}
