import { REMOTE_MODELS } from "../handheld-electronics/REMOTE_MODELS";
import { REMOTE_BUILD } from "../handheld-electronics/REMOTE_BUILD";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRemote } from "../../../../templates/props/AutoMovieArchetypeRemote";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { remoteKeyField } from "../handheld-electronics/remoteKeyField";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { deviceCase } from "./deviceCase";
import { pressedKeyBank } from "./pressedKeyBank";

type Measure = IObjectPart.Measure;

/**
 * Density of a remote's case with the battery and boards in it, kg/m³. With it the catalogue
 * remote weighs what its maker states.
 */
const HOUSING: number = 1580;

/** An upright remote whose round keys stand out of its front by their stroke. */
export function declareRemotePart(
  params: AutoMovieArchetypeRemote.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeRemote.MODELS = REMOTE_MODELS;
  const build: AutoMovieArchetypeRemote.IBuild = { ...REMOTE_BUILD, ...params.build };
  const { size, kg, sizing } = deviceCase("remote", params.model ?? "siri", models, params);
  const { width, height, thickness } = size;
  const { button, keys, hold } = build;
  const face: Measure = scaled<string>(0.5, thickness);
  const stroke: Measure = scaled<string>(build.travel, thickness);
  const recessDepth: Measure = scaled<string>(build.room, stroke);
  const field = remoteKeyField<string>(keys, width, height);
  // Local +Y points through the face and local -Z up the field.
  const buttonAt = (name: string, site: string, x: Measure, y: Measure, diameter: number) => ({
    [`${name}Bank`]: pressedKeyBank(
      { at: [0, 0, face], turn: OBJECT_TURNS.Y_TO_POS_Z, width, depth: height },
      { height: stroke, stroke },
      { diameter: scaled<string>(scaled<never>(build.cap, diameter), width) },
      [{ name, control: name, site, x, z: scaled<string>(-1, y) }],
    ),
  });
  const device = declareObjectPart({
    kg,
    components: buttonAt("button", "buttonPush", 0, scaled<string>(button.y, height), button.diameter),
    groups: [{
      count: field.rows,
      index: "row",
      each: {
        groups: [{
          count: field.columns,
          index: "column",
          each: { components: buttonAt(field.id, field.site, field.x, field.y, keys.diameter) },
        }],
      },
    }],
    pieces: {
      case: boxPiece([width, height, thickness], {
        matter: "plastic",
        kgPerM3: HOUSING,
        at: [0, scaled<string>(0.5, height), 0],
        slab: {
          along: "z",
          corner: scaled<string>(build.corner, width),
          round: scaled<string>(0.2, thickness),
        },
      }),
      keyRecess: boxPiece(
        [scaled<string>(keys.across, width), scaled<string>(keys.down, height), recessDepth],
        {
          matter: "plastic",
          drawn: true,
          at: [0, scaled<string>(keys.y, height), difference<string>(face, scaled<string>(0.5, recessDepth))],
        },
      ),
    },
    sites: {
      grip: bodyGrip(
        [0, scaled<string>(hold.y, height), 0],
        "y-z",
        scaled<string>(hold.length, height),
        face,
        { matter: "plastic" },
      ),
      pinch: bodyGrip([0, hold.pinch, 0], "x-z", width, face, { matter: "plastic" }),
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(device, sizing) },
    joins: {},
    ...forwarded("drawn", device),
  });
}
