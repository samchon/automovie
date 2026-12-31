import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Radius of the handle's two ends, of its thickest place; an estimate. */
const ENDS: number = 0.85;

/** Where the handle is thickest, of its length from the butt; an estimate. */
const BELLY: number = 0.15;

/** A trowel along `+Z` from its butt, its scoop on the ground. */
export function declareHandTrowelPart(
  params: AutoMovieArchetypeGardenTool.IHandTrowelPartParams,
  reference: (typeof AutoMovieArchetypeGardenTool.REFERENCE)["handTrowel"],
  form: AutoMovieArchetypeGardenTool.IForms["handTrowel"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.handle]);
  const { handleLength, bladeLength, bladeWidth, bladeThickness, neckDiameter } = size;
  const radius: Measure = scaled<string>(0.5, size.handleDiameter);
  const neck: Measure = scaled<string>(0.5, neckDiameter);
  const start: Measure = sum<string>(handleLength, size.neckLength);
  const middle: Measure = sum<string>(start, scaled<string>(0.5, bladeLength));
  const socket: IObjectPart.Point = [0, radius, handleLength];
  const held = { matter: "wood" } as const;
  const handle = fitHandle(
    params.handle,
    { at: socket, turn: OBJECT_TURNS.Y_TO_NEG_Z },
    {
      pieces: {
        handle: turnedPiece(
          [
            { y: 0, radius: scaled<string>(ENDS, radius) },
            { y: scaled<string>(BELLY, handleLength), radius },
            { y: handleLength, radius: scaled<string>(ENDS, radius) },
          ],
          { ...held, at: [0, radius, 0], turn: OBJECT_TURNS.Y_TO_POS_Z },
        ),
      },
      sites: {
        grip: bodyGrip(
          [0, radius, scaled<string>(0.5, handleLength)],
          "z+y",
          handleLength,
          radius,
          held,
        ),
      },
    },
  );
  return declareObjectPart({
    kg,
    pieces: {
      // It ends one of its diameters inside the scoop, on the scoop's floor.
      neck: rodBetween(
        neck,
        [0, sum<string>(bladeThickness, neck), sum<string>(start, neckDiameter)],
        socket,
        { matter: "steel" },
      ),
      blade: {
        // The box stands for the flat sheet that is bent into the scoop.
        ...boxPiece([bladeWidth, bladeLength, bladeThickness], {
          matter: "steel",
          at: [0, scaled<string>(0.5, bladeThickness), middle],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
        drawing: scoopOf(form, bladeLength, bladeWidth, size.bladeDepth, bladeThickness),
      },
      ...handle.pieces,
    },
    components: handle.components,
    sites: {
      scoopBlade: {
        at: [0, bladeThickness, middle],
        surface: { type: "rectangle", width: bladeWidth, depth: bladeLength },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
}

/** The bent sheet from the neck to the tip, its own `+Y` toward the tip and `+Z` down. */
function scoopOf(
  { scoop, trough }: AutoMovieArchetypeGardenTool.IForms["handTrowel"],
  length: Measure,
  width: Measure,
  depth: Measure,
  thickness: Measure,
): IObjectPart.IPiece["drawing"] {
  return AutoMovieArchetypeSketch.loft<string>(
    scoop.map(({ along, size }) => {
      const row = (side: 1 | -1): AutoMovieArchetypeSketch.ISection["outline"] =>
        trough.map(({ across, up }) => ({
          point: [
            scaled<string>(scaled<string>(across, size), width),
            difference<string>(
              scaled<string>(scaled<string>(-0.5, side), thickness),
              scaled<string>(scaled<string>(up, size), depth),
            ),
          ],
          corner: true,
        }));
      return AutoMovieArchetypeSketch.section<string>(scaled<string>(difference<string>(along, 0.5), length), [
        ...[...row(-1)].reverse(),
        ...row(1),
      ]);
    }),
  );
}
