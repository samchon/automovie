import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { SIEGE_ENGINE_HOOK } from "../siege-geometry/SIEGE_ENGINE_HOOK";
import { SIEGE_ENGINE_SHARES } from "../siege-geometry/SIEGE_ENGINE_SHARES";
import { SIEGE_ENGINE_SIZES } from "../siege-geometry/SIEGE_ENGINE_SIZES";
import type { ISiegeEngineSizes } from "./ISiegeEngineSizes";

type Measure = IObjectPart.Measure;

const { times } = MEASURE;

/**
 * The sizes of a siege engine: its author's, those of the reference engine of its kind, and the
 * sections that follow the long arm.
 */
export function siegeEngineSizes(
  params: AutoMovieArchetypeSiegeEngine.IPartParams,
): ISiegeEngineSizes {
  const { kind = "trebuchet" } = params;
  const reference = SIEGE_ENGINE_SIZES[kind];
  const ownPull: AutoMovieArchetypeSiegeEngine.Pull = kind === "trebuchet" ? "box" : "crew";
  const { pull = ownPull } = params;
  const shares = { boxSide: SIEGE_ENGINE_SHARES.trebuchet.boxSide, ...SIEGE_ENGINE_SHARES[kind] };
  const { size, kg } = ownSizes(
    {
      armLength: reference.armLength,
      shortArm: reference.shortArm,
      axleHeight: reference.axleHeight,
      frameWidth: reference.frameWidth,
      winchRadius: reference.winchRadius,
      winchHeight: reference.winchHeight,
      crankGrip: reference.crankGrip,
      pouchWidth: reference.pouchWidth,
      pinLength: reference.pinLength,
      mass: reference.mass,
    },
    params,
    [
      pull === ownPull ? undefined : pull,
      params.armMass,
      pull === "box" ? params.counterweight : undefined,
      params.post,
      params.beam,
      pull === "box" ? params.boxSide : undefined,
      params.buttDiameter,
      params.tipDiameter,
      params.axleDiameter,
      params.drumDiameter,
      params.pouchDepth,
      params.pouchWall,
      params.pinDiameter,
    ],
  );
  const section = (key: keyof typeof shares): Measure =>
    params[key] ?? times(shares[key], size.armLength);
  const beam: Measure = section("beam");
  const armChanged: boolean = [
    params.armLength,
    params.shortArm,
    params.buttDiameter,
    params.tipDiameter,
  ].some((own) => own !== undefined);
  return {
    ...size,
    kg,
    beam,
    post: section("post"),
    boxSide: section("boxSide"),
    butt: times(0.5, section("buttDiameter")),
    tip: times(0.5, section("tipDiameter")),
    axle: times(0.5, section("axleDiameter")),
    drum: times(0.5, params.drumDiameter ?? beam),
    pouchDepth: params.pouchDepth ?? times(0.5, size.pouchWidth),
    pouchWall: params.pouchWall ?? { operator: "/", left: size.pouchWidth, right: 6 },
    cord: times(0.5, params.cordDiameter ?? reference.cordDiameter),
    pin: times(0.5, params.pinDiameter ?? reference.pinDiameter),
    pinTravel: params.pinTravel ?? reference.pinTravel,
    cocked: params.cocked ?? reference.cocked,
    winchRatio: params.winchRatio ?? reference.winchRatio,
    hookLength: params.hookLength ?? SIEGE_ENGINE_HOOK.hookLength,
    hookAngle: params.hookAngle ?? SIEGE_ENGINE_HOOK.hookAngle,
    armKg: params.armMass ?? (armChanged ? undefined : reference.armMass),
    boxKg: pull === "box" ? (params.counterweight ?? reference.counterweight) : undefined,
    slingLength: params.sling === "folded" ? undefined : params.slingLength,
  };
}
