import { wheelLockRelease } from "../../wheeled-carriages/wheelLockRelease";
import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelchair";
import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { MATERIAL_DENSITIES } from "../../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../../authored-measures/difference";
import { scaled } from "../../authored-measures/scaled";
import { WHEELCHAIR_COLORS } from "../../wheeled-carriages/WHEELCHAIR_COLORS";
import { WHEELCHAIR_RECIPE_MODELS } from "../../wheeled-carriages/WHEELCHAIR_RECIPE_MODELS";
import { WHEELCHAIR_RECIPE_RANGES } from "../../wheeled-carriages/WHEELCHAIR_RECIPE_RANGES";
import { WHEELCHAIR_RECIPE_UNITS } from "../../wheeled-carriages/WHEELCHAIR_RECIPE_UNITS";
import { WHEELCHAIR_REFERENCE } from "../../wheeled-carriages/WHEELCHAIR_REFERENCE";
import { WHEELCHAIR_RIMS } from "../../wheeled-carriages/WHEELCHAIR_RIMS";
import { placedPort } from "../placedPort";
import { repeatedRow } from "../repeatedRow";
import { statedCounts } from "../statedCounts";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import { MATERIAL_FINISH } from "../mechanism/MATERIAL_FINISH";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { braking } from "../mechanism/braking";
import { defaultPartDrawing } from "../mechanism/defaultPartDrawing";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { least } from "../mechanism/least";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { forwarded } from "../mechanism/forwarded";
import { plus } from "../mechanism/plus";
import { product } from "../mechanism/product";
import { rollingWheel } from "../mechanism/rollingWheel";
import { roundContact } from "../mechanism/roundContact";
import { seatContact } from "../mechanism/seatContact";
import { sidePairs } from "../mechanism/sidePairs";
import { sized } from "../mechanism/sized";
import { spokeCount } from "../mechanism/spokeCount";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { trailingCastor } from "./trailingCastor";

type Dimension = AutoMovieArchetypeWheelchair.Dimension;
type Drawn = Dimension | "seatPitch" | "seatDrop" | "seatRear" | "casterDrop" | "braceRise"
  | "backPitch" | "caneRise" | "caneSetback";
type Size = Readonly<Record<Drawn, PartMeasure>>;
type Paint = Readonly<Record<AutoMovieArchetypeWheelchair.Colored, string>>;

const SIDES = [["left", 1], ["right", -1]] as const;

/** Constraints that keep a wheelchair's frame, footplates, casters and rear wheels clear. */
function constraintsOf(
  rims: boolean,
  locks: boolean,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  const outside = rims ? { rimGap: -2, rimTube: -2 } : {};
  return [
    {
      terms: { casterRise: 1, casterLeg: -1 },
      minimum: 0,
      reason: "A caster's crown stands over its wheel, half a fork leg clear of it.",
    },
    {
      terms: {
        seatHeight: 1,
        seatThickness: -1,
        frameTube: -2,
        casterRise: -1,
        casterDiameter: -1,
      },
      minimum: 0,
      reason: "The seat's rails run over the lower ones, which lie on the casters.",
    },
    {
      terms: { footDrop: 1 },
      minimum: 0,
      open: "minimum",
      reason: "The footDrop must be positive so the footplates hang below the seat.",
    },
    {
      terms: { seatHeight: 1, footDrop: -1, plateThickness: -0.5 },
      minimum: 0.01,
      reason: "The footplates hang clear of the ground.",
    },
    {
      terms: { length: 1, wheelDiameter: -0.5, seatDepth: -1, plateDepth: -1 },
      minimum: 0,
      reason: "The footplates stand ahead of the seat.",
    },
    {
      terms: { seatDepth: 1, casterSetback: -1 },
      minimum: 0.1,
      reason: "The casters stand under the front of the seat.",
    },
    {
      terms: { armFront: 1, armRear: -1 },
      minimum: 0.01,
      reason: "An armrest's two posts stand one behind the other.",
    },
    {
      terms: { width: 1, seatWidth: -1, tyreWidth: -2, ...outside },
      minimum: 0,
      reason: "The rear wheels stand beside the seat inside the overall width.",
    },
    {
      terms: { width: 1, seatWidth: -1, tyreWidth: -1, hubLength: -1, ...outside },
      minimum: 0,
      reason: "The rear wheels' hubs turn beside the frame.",
    },
    ...(rims
      ? [
          {
            terms: { wheelDiameter: 1, rimDiameter: -1, rimTube: -1 },
            minimum: 0,
            reason: "A handrim is no larger than its wheel.",
          },
        ]
      : []),
    ...(locks
      ? [
          {
            terms: { lockReach: 1, lockThrow: -1 },
            minimum: 0.01,
            reason: "The lock's shoe reaches the tyre before its lever lies level.",
          },
        ]
      : []),
  ];
}

/**
 * Declare a wheelchair as a composable part standing at `Y = 0` under its rear axle, facing `+Z`.
 *
 * Self-propelled chairs carry handrims on their rear wheels; wheel locks hold each rear wheel
 * without removing its spin coordinate; removable armrests slide out of side sockets.
 */
export function declareWheelchairPart(params: AutoMovieArchetypeWheelchair.IPartParams = {}): IAutoMoviePartAssembly {
  const {
    kind = "selfPropelled",
    model,
    handrims,
    wheelLocks = false,
    swingAwayFootplates = false,
    removableArmrests = false,
    wheelSpokes = 24,
    rimStays = 6,
    colors,
    drawings,
    ...stated
  } = params;
  const rims: boolean = handrims ?? WHEELCHAIR_RIMS[kind];
  const paint: Paint = { ...WHEELCHAIR_COLORS, ...colors };
  const models = WHEELCHAIR_RECIPE_MODELS[kind];
  const ranges = WHEELCHAIR_RECIPE_RANGES[kind];
  const keys = Object.keys(models) as AutoMovieArchetypeWheelchair.Model[];
  const reference: AutoMovieArchetypeWheelchair.IKindModels = { selfPropelled: "sErgo125-400-7", transport: "ergo2-410-7" };
  const chosenKey = model === "specimen" ? undefined : model ?? reference[kind];
  const listed = chosenKey === undefined ? {} : models[chosenKey];
  const range = chosenKey === undefined ? undefined : ranges[chosenKey];
  const ranged = range === undefined ? {} : middled<Dimension>(range);
  const defaults = {
    ...WHEELCHAIR_REFERENCE.chair,
    ...(rims ? WHEELCHAIR_REFERENCE.rims : {}),
    ...(wheelLocks ? WHEELCHAIR_REFERENCE.locks : {}),
    ...(removableArmrests ? WHEELCHAIR_REFERENCE.mounts : {}),
    ...ranged,
    ...listed,
  };
  const drawUnits = {
    ...WHEELCHAIR_RECIPE_UNITS,
    seatPitch: "degrees", seatDrop: "m", seatRear: "m", casterDrop: "m", braceRise: "m",
    backPitch: "degrees", caneRise: "m", caneSetback: "m",
  } as const;
  const own = sized<Dimension>(defaults, stated);
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  for (const name of Object.keys(drawUnits) as Drawn[]) {
    const value = own[name as Dimension];
    if (value !== undefined) bindings[name] = value;
  }
  const size = Object.fromEntries(
    (Object.keys(drawUnits) as Drawn[]).map((name) => [name, { dimension: name }]),
  ) as Record<Drawn, PartMeasure>;
  const part = wheelchair(
    size,
    {
      rims,
      locks: wheelLocks,
      swingAway: swingAwayFootplates,
      mounted: removableArmrests,
      wheelSpokes,
      rimStays,
    },
    paint,
    drawings,
  );
  // Note: uses.drawn is retained because IAutoMoviePartAssembly has no assembly-level `bindings` field.
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(part, {
        draw: AutoMovieArchetypeDraw.draw<Drawn>({
          family: "wheelchair",
          ...(model === undefined ? {} : {
            choices: {
              model: {
                value: model,
                options: Object.fromEntries([...keys, "specimen"].map((key) => [key, {}])),
              },
            },
          }),
          units: drawUnits,
          laws: {
            seatPitch: difference<Drawn>(90, { dimension: "seatTilt" }),
            seatDrop: { type: "run", rise: "seatDepth", angle: "seatPitch" },
            seatRear: difference<Drawn>({ dimension: "seatHeight" }, { dimension: "seatDrop" }),
            casterDrop: { type: "run", rise: "casterSetback", angle: "seatPitch" },
            braceRise: { type: "run", rise: "hangerTube", angle: "seatPitch" },
            backPitch: difference<Drawn>(90, { dimension: "backAngle" }),
            caneRise: difference<Drawn>(
              difference<Drawn>({ dimension: "height" }, scaled<Drawn>(0.5, { dimension: "gripDiameter" })),
              { dimension: "seatRear" },
            ),
            caneSetback: { type: "run", rise: "caneRise", angle: "backPitch" },
          },
          constraints: constraintsOf(rims, wheelLocks),
          unseeded: "midpoint",
        }),
        bindings,
      }),
    },
    joins: {},
    ...forwarded("drawn", part),
  });
}

function wheelchair(
  S: Size,
  options: Readonly<{
    rims: boolean;
    locks: boolean;
    swingAway: boolean;
    mounted: boolean;
    wheelSpokes: number;
    rimStays: number;
  }>,
  paint: Paint,
  drawings: AutoMovieArchetypeWheelchair.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { rims, locks, swingAway, mounted, wheelSpokes, rimStays } = options;
  const wheel: PartMeasure = times(0.5, S.wheelDiameter);
  const halfSeat: PartMeasure = times(0.5, S.seatWidth);
  const tube: PartMeasure = times(0.5, S.frameTube);
  const cross: PartMeasure = times(0.5, S.hangerTube);
  const grip: PartMeasure = times(0.5, S.gripDiameter);
  const frame: PartMeasure = minus(halfSeat, tube);
  const rimOut: PartMeasure = rims ? plus(S.rimGap, S.rimTube) : 0;
  const tyre: PartMeasure = minus(times(0.5, S.width), rimOut, times(0.5, S.tyreWidth));
  const pin: PartMeasure = minus(S.seatDepth, S.casterSetback);
  const under: PartMeasure = plus(S.casterDiameter, S.casterRise);
  const lower: PartMeasure = plus(under, tube);
  const arm: PartMeasure = plus(S.seatHeight, S.armHeight);
  const footY: PartMeasure = minus(S.seatHeight, S.footDrop);
  const footFront: PartMeasure = minus(S.length, wheel);
  const footBack: PartMeasure = minus(footFront, S.plateDepth);

  const { seatRear } = S;
  const seatTurn = tilted("x", times(-1, S.seatTilt));
  const backTurn = tilted("x", times(-1, S.backAngle));
  const caneTopY: PartMeasure = plus(seatRear, S.caneRise);
  const caneTopZ: PartMeasure = times(-1, S.caneSetback);
  const railFrontY: PartMeasure = minus(S.seatHeight, S.seatThickness, tube);
  const railRearY: PartMeasure = minus(seatRear, S.seatThickness, tube);
  const pinY = minus(railFrontY, S.casterDrop);

  const frameFinish = { ...BY_VOLUME, color: paint.frame };
  const clothFinish = { ...BY_VOLUME, color: paint.cloth };
  const rubberFinish = { ...BY_VOLUME, color: paint.rubber };
  const alloyFinish = { ...BY_VOLUME, color: paint.alloy };
  const plasticFinish = { ...BY_VOLUME, color: paint.plastic };
  const leverFinish = { ...BY_VOLUME, color: paint.lever };
  const axleFinish = { ...BY_VOLUME, color: paint.axle };

  const front = [0, times(0.5, S.seatThickness), times(0.5, S.seatDepth)] as const;
  const solids: Record<string, IPartSolid> = {
    seat: {
      ...boxSolid(
        "foamRubber",
        [S.seatWidth, S.seatThickness, S.seatDepth],
        [0, S.seatHeight, S.seatDepth],
        { ...clothFinish, turn: seatTurn },
      ),
      origin: front,
      sites: { seat: seatContact([S.seatWidth, S.seatDepth], front) },
    },
    back: {
      ...boxSolid(
        "foamRubber",
        [S.seatWidth, S.backHeight, S.backThickness],
        [0, seatRear, 0],
        { ...clothFinish, turn: backTurn },
      ),
      origin: [0, times(-0.5, S.backHeight), 0],
    },
  };
  const sites: Record<string, IPartContact> = {};
  const members: Record<string, IPartMember> = {};
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
  const pairs: (readonly [string, string])[] = [
    ...sidePairs("Spin", "Grip", "Footplate", "Arm", "CasterSwivel", "CasterSpin"),
  ];
  const opposed: string[] = ["leftCasterSwivel", "rightCasterSwivel"];

  for (const [side, sign] of SIDES) {
    const xFrame: PartMeasure = times(sign, frame);
    const xSeat: PartMeasure = times(sign, halfSeat);
    const xTyre: PartMeasure = times(sign, tyre);
    const footMinX: PartMeasure = sign > 0 ? 0 : times(-1, halfSeat);
    const footMaxX: PartMeasure = sign > 0 ? halfSeat : 0;

    const footplateSolid: IPartSolid = blockSolid(
      "polypropylene",
      [footMinX, minus(footY, times(0.5, S.plateThickness)), footBack],
      [footMaxX, plus(footY, times(0.5, S.plateThickness)), footFront],
      plasticFinish,
    );
    const hangerSolid: IPartSolid = barSolid(
      "steel",
      [cross, 0],
      [xFrame, railFrontY, S.seatDepth],
      [xSeat, footY, times(0.5, plus(footBack, footFront))],
      frameFinish,
    );
    const footplateSite: IPartContact = padContact(
      [halfSeat, S.plateDepth],
      [times(times(0.5, sign), halfSeat), plus(footY, times(0.5, S.plateThickness)), times(0.5, plus(footBack, footFront))],
      facing("+y"),
    );
    if (swingAway) {
      const hingeName = side === "left" ? "footplateHingeLeft" : "footplateHingeRight";
      members[hingeName] = {
        joint: {
          type: "hinge",
          at: [xFrame, S.seatHeight, S.seatDepth],
          turn: facing(sign > 0 ? "+y" : "-y", "+z"),
          range: [0, 90],
          home: 0,
        },
        solids: {
          footplate: footplateSolid,
          hanger: hangerSolid,
        },
        sites: { [`${side}Footplate`]: footplateSite },
      };
    } else {
      solids[`footplate${side}`] = footplateSolid;
      solids[`hanger${side}`] = hangerSolid;
      sites[`${side}Footplate`] = footplateSite;
    }

    const postBottom: PartMeasure = least(minus(lower, tube), minus(wheel, tube));
    solids[`postRear${side}`] = barSolid(
      "steel",
      [tube, minus(tube, S.frameWall)],
      [xFrame, postBottom, 0],
      [xFrame, seatRear, 0],
      frameFinish,
    );
    solids[`cane${side}`] = barSolid(
      "steel",
      [tube, minus(tube, S.frameWall)],
      [xFrame, seatRear, 0],
      [xFrame, caneTopY, caneTopZ],
      frameFinish,
    );
    solids[`handle${side}`] = tubeSolid(
      "rubber",
      [grip, 0],
      S.gripLength,
      [xFrame, caneTopY, minus(caneTopZ, S.gripLength)],
      { ...rubberFinish, turn: facing("+z") },
    );
    sites[`${side}Grip`] = gripContact(
      S.gripLength,
      grip,
      [xFrame, caneTopY, minus(caneTopZ, times(0.5, S.gripLength))],
      facing("+y", "+z"),
    );
    solids[`postFront${side}`] = barSolid(
      "steel",
      [tube, minus(tube, S.frameWall)],
      [xFrame, under, pin],
      [xFrame, pinY, pin],
      frameFinish,
    );
    solids[`railUpper${side}`] = barSolid(
      "steel",
      [tube, minus(tube, S.frameWall)],
      [xFrame, railRearY, 0],
      [xFrame, railFrontY, S.seatDepth],
      frameFinish,
    );
    solids[`railLower${side}`] = barSolid(
      "steel",
      [tube, minus(tube, S.frameWall)],
      [xFrame, lower, 0],
      [xFrame, lower, pin],
      frameFinish,
    );
    solids[`axle${side}`] = barSolid(
      "steel",
      [times(0.5, S.axleDiameter), 0],
      [xFrame, wheel, 0],
      [times(sign, plus(tyre, times(0.5, S.hubLength))), wheel, 0],
      axleFinish,
    );
    const braceZ: PartMeasure = plus(times(0.5, pin), times(sign, cross));
    const braceY = plus(times(0.5, plus(railRearY, pinY)), times(times(0.5, sign), S.braceRise));
    solids[`brace${side}`] = barSolid(
      "steel",
      [cross, 0],
      [xFrame, lower, braceZ],
      [times(-1, xFrame), braceY, braceZ],
      frameFinish,
    );

    // Armrest: either fixed to the frame or sliding out of two sockets.
    const armFrontZ: PartMeasure = product(S.armFront, S.seatDepth);
    const armRearZ: PartMeasure = product(S.armRear, S.seatDepth);
    const armRadius: PartMeasure = times(0.5, S.armThickness);
    const armSolid = barSolid(
      "foamRubber",
      [armRadius, 0],
      [xSeat, arm, 0],
      [xSeat, arm, S.seatDepth],
      rubberFinish,
    );
    const armSite = padContact(
      [S.armThickness, S.seatDepth],
      [xSeat, plus(arm, armRadius), times(0.5, S.seatDepth)],
      facing("+y"),
    );
    if (!mounted) {
      solids[`arm${side}`] = armSolid;
      solids[`armPostRear${side}`] = barSolid(
        "steel",
        [cross, 0],
        [xSeat, plus(railRearY, product(S.armRear, S.seatDrop)), armRearZ],
        [xSeat, arm, armRearZ],
        frameFinish,
      );
      solids[`armPostFront${side}`] = barSolid(
        "steel",
        [cross, 0],
        [xSeat, plus(railRearY, product(S.armFront, S.seatDrop)), armFrontZ],
        [xSeat, arm, armFrontZ],
        frameFinish,
      );
      sites[`${side}Arm`] = armSite;
    } else {
      const postRadius: PartMeasure = times(0.5, S.postDiameter);
      const bore: PartMeasure = plus(postRadius, S.postFit);
      const socket: PartMeasure = plus(bore, S.socketWall);
      const mouth: PartMeasure = plus(S.seatHeight, times(0.5, S.postDepth));
      const sockX: PartMeasure = times(sign, plus(halfSeat, socket));
      const sockLen: PartMeasure = plus(S.postDepth, S.socketFloor);
      const armSolids: Record<string, IPartSolid> = { pad: armSolid };
      for (const [end, z] of [["Rear", armRearZ], ["Front", armFrontZ]] as const) {
        solids[`armSocket${side}${end}`] = tubeSolid(
          "steel",
          [socket, bore],
          sockLen,
          [sockX, minus(mouth, sockLen), z],
          frameFinish,
        );
        armSolids[`post${end}`] = barSolid(
          "steel",
          [postRadius, 0],
          [sockX, minus(mouth, S.postDepth), z],
          [sockX, arm, z],
          leverFinish,
        );
        armSolids[`collar${end}`] = tubeSolid(
          "steel",
          [socket, postRadius],
          S.postCollar,
          [sockX, mouth, z],
          frameFinish,
        );
      }
      members[`${side}ArmRelease`] = {
        joint: {
          type: "slide",
          at: [xSeat, arm, times(0.5, S.seatDepth)],
          turn: facing("+y"),
          range: [0, plus(S.postDepth, S.postLift)],
          home: 0,
        },
        solids: armSolids,
        sites: { [`${side}Arm`]: armSite },
      };
    }

    // Rear spoked wheel, optional handrim on the same spinning member.
    const spinName = `${side}Spin`;
    const wheelMember = rollingWheel(spinName, {
      centre: [xTyre, wheel, 0],
      radius: wheel,
      build: {
        width: S.tyreWidth,
        tyre: S.tyreDepth,
        rim: S.wheelRim,
        hub: times(0.5, S.hubDiameter),
        hubLength: S.hubLength,
        axle: times(0.5, S.axleDiameter),
        spoke: times(0.5, S.spokeDiameter),
        spokes: wheelSpokes,
      },
      materials: { tyre: "rubber", rim: "aluminium", spoke: "steel" },
      weights: { tyre: BY_VOLUME.weight, rim: BY_VOLUME.weight, spoke: BY_VOLUME.weight },
      colors: { tyre: paint.rubber, rim: paint.alloy, spoke: paint.alloy },
    })[spinName]!;

    if (rims) {
      const rimRadius: PartMeasure = times(0.5, S.rimDiameter);
      const rimTubeRadius: PartMeasure = times(0.5, S.rimTube);
      const rimX: PartMeasure = times(
        sign,
        plus(tyre, times(0.5, S.tyreWidth), S.rimGap, rimTubeRadius),
      );
      const stayRoot: PartMeasure = minus(wheel, S.tyreDepth, times(0.5, S.wheelRim));
      const stayEdgeX: PartMeasure = times(sign, plus(tyre, times(0.5, S.tyreWidth)));
      const rimSolids: Record<string, IPartSolid> = {
        handrim: tubeSolid(
          "aluminium",
          [plus(rimRadius, rimTubeRadius), minus(rimRadius, rimTubeRadius)],
          S.rimTube,
          [minus(rimX, rimTubeRadius), wheel, 0],
          { ...alloyFinish, turn: facing("+x", "+z") },
        ),
        stay: {
          ...barSolid(
            "aluminium",
            [times(0.5, S.rimStay), 0],
            [stayRoot, stayEdgeX, 0],
            [rimRadius, rimX, 0],
            alloyFinish,
          ),
          at: [0, wheel, 0],
          turn: facing("+x", "+z"),
          course: { shape: { type: "circle", clockwise: true }, count: rimStays, least: 1, first: 0 },
        },
      };
      members[spinName] = {
        ...wheelMember,
        solids: { ...wheelMember.solids, ...rimSolids },
        sites: {
          ...wheelMember.sites,
          [`${side}RimGrip`]: roundContact(
            rimRadius,
            [rimX, wheel, 0],
            facing(sign > 0 ? "-x" : "+x", "+z"),
            S.rimTube,
          ),
        },
      };
    } else {
      members[spinName] = wheelMember;
    }

    // Front trailing caster.
    const castor = trailingCastor(
      {
        x: xFrame,
        z: pin,
        under,
        radius: times(0.5, S.casterDiameter),
        width: S.casterWidth,
        leg: S.casterLeg,
        trail: S.casterTrail,
        toward: -1,
        swivel: `${side}CasterSwivel`,
        roll: `${side}CasterSpin`,
      },
      { fork: frameFinish, tread: rubberFinish },
    );
    Object.assign(solids, castor.fixed);
    Object.assign(members, castor.members);

    // Optional push-to-lock rear wheel brake.
    if (locks) {
      const shoeRadius: PartMeasure = times(0.5, S.lockShoe);
      const station: PartMeasure = plus(wheel, shoeRadius, S.lockThrow);
      // At the stop the shoe centre is level with the wheel axle.
      const pivotY: PartMeasure = plus(wheel, {
        function: "sqrt",
        of: minus(product(S.lockReach, S.lockReach), product(S.lockThrow, S.lockThrow)),
      });
      const shoeY: PartMeasure = minus(pivotY, S.lockReach);
      const topY: PartMeasure = plus(S.seatHeight, S.lockRise);
      const lockPivot: PartPoint = [xTyre, pivotY, station];
      solids[`lockBracket${side}`] = barSolid(
        "steel",
        [times(0.5, S.lockBracket), 0],
        [xFrame, pivotY, pin],
        lockPivot,
        frameFinish,
      );
      const lockName = `${side}WheelLock`;
      members[lockName] = {
        joint: {
          type: "hinge",
          at: lockPivot,
          turn: facing("+x", "+y"),
          range: [0, { function: "asin", of: { operator: "/", left: S.lockThrow, right: S.lockReach } }],
          home: 0,
        },
        solids: {
          lever: barSolid(
            "steel",
            [times(0.5, S.lockLever), 0],
            [xTyre, shoeY, station],
            [xTyre, topY, station],
            leverFinish,
          ),
          shoe: barSolid(
            "steel",
            [shoeRadius, 0],
            [minus(xTyre, times(0.5, S.tyreWidth)), shoeY, station],
            [plus(xTyre, times(0.5, S.tyreWidth)), shoeY, station],
            leverFinish,
          ),
          grip: barSolid(
            "rubber",
            [times(0.5, S.lockGrip), 0],
            [xTyre, minus(topY, S.lockGripLength), station],
            [xTyre, topY, station],
            rubberFinish,
          ),
        },
        sites: {
          [`${side}WheelLockGrip`]: gripContact(
            S.lockGripLength,
            times(0.5, S.lockGrip),
            [xTyre, minus(topY, times(0.5, S.lockGripLength)), station],
            facing("-z", "+y"),
          ),
        },
      };
      couplings.push(braking(spinName, lockName, wheelLockRelease(S.lockThrow, S.lockReach)));
    }
  }

  if (rims) pairs.push(...sidePairs("RimGrip"));
  if (locks) pairs.push(...sidePairs("WheelLock", "WheelLockGrip"));
  if (swingAway) pairs.push(["footplateHingeLeft", "footplateHingeRight"]);
  if (mounted) pairs.push(...sidePairs("ArmRelease"));

  const allMembers: Record<string, IPartMember> = { body: { solids, sites }, ...members };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const pubPorts: Record<string, IAutoMoviePartRef> = {};
  const pubSites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {};
  const contacts: Record<string, Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]>> = {};

  for (const name of Object.keys(allMembers)) {
    frames[name] = {};
    contacts[name] = {};
  }
  frames.body!.base = placedPort({ at: [0, 0, 0], accepts: "base" });
  pubPorts.base = AutoMovieArchetypePart.ref("body", "base");

  for (const [name, member] of Object.entries(allMembers)) {
    if (name !== "body") {
      const carrier = member.on ?? "body";
      const by = member.joint ?? member.mount ?? { at: [0, 0, 0] as const };
      const source = AutoMovieArchetypePart.ref(carrier, `${name}Mount`);
      const target = AutoMovieArchetypePart.ref(name, "root");
      frames[carrier]![source.name] = placedPort(by);
      frames[name]!.root = member.joint === undefined
        ? placedPort({ at: [0, 0, 0], accepts: "base" })
        : placedPort({ at: member.joint.at, turn: member.joint.turn, accepts: "base" });
      if (!("type" in by)) {
        joins[name] = AutoMovieArchetypePart.fixed(source, target);
      } else {
        const joint: IAutoMoviePartAxis = {
          type: by.type, from: source, to: target, range: by.range,
          ...(by.home === undefined ? {} : { home: by.home }),
          ...(by.drive === undefined ? {} : { drive: by.drive }),
        };
        joins[name] = joint;
        controls[name] = { joint: name };
      }
    }
    for (const [key, solid] of Object.entries(member.solids ?? {})) {
      const id = `${name}-${key}`;
      const drawing = solid.yields !== undefined ? undefined : (drawings?.[id] ?? solid.drawing ?? defaultPartDrawing(solid));
      const local: Record<string, IAutoMoviePartLeaf.IPort> = { origin: placedPort({ at: solid.origin ?? [0, 0, 0], accepts: "base" }), ...solid.ports };
      const localSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
      for (const [site, { at, turn, ...surface }] of Object.entries(solid.sites ?? {})) {
        const mount = placedPort({ at, turn });
        local[site] = mount;
        localSites[site] = { ...surface, frame: mount.frame };
        const ref = AutoMovieArchetypePart.ref(id, site);
        pubPorts[site] = ref;
        pubSites[site] = ref;
      }
      const leaf = AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape, material: solid.material, ...MATERIAL_FINISH[solid.material],
          ...(solid.baseColor === undefined ? {} : { baseColor: solid.baseColor }),
          ...(solid.color === undefined ? {} : { color: solid.color }),
          ...(solid.opacity === undefined ? {} : { opacity: solid.opacity }),
          ...(solid.roughness === undefined ? {} : { roughness: solid.roughness }),
          ...(solid.emissive === undefined ? {} : { emissive: solid.emissive }),
          weight: solid.weight ?? { type: "density", kgPerM3: MATERIAL_DENSITIES[solid.material] },
        },
        ports: local,
        ...(solid.sites === undefined ? {} : { sites: localSites }),
        ...(drawing === undefined ? {} : { drawing }),
        ...(solid.yields === undefined ? {} : { yields: solid.yields }),
      });
      const place = `solid-${key}`;
      frames[name]![place] = placedPort({ at: solid.at, turn: solid.out === undefined ? solid.turn : { out: solid.out } });
      uses[id] = solid.course !== undefined ? AutoMovieArchetypePart.use(repeatedRow(key, leaf, solid.course, [])) : AutoMovieArchetypePart.use(leaf);
      joins[id] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(name, place),
        AutoMovieArchetypePart.ref(id, solid.course !== undefined ? "base" : "origin"),
      );
    }
    for (const [key, { at, turn, ...surface }] of Object.entries(member.sites ?? {})) {
      const mount = placedPort({ at, turn });
      contacts[name]![key] = { ...surface, frame: mount.frame };
      frames[name]![key] = mount;
      pubPorts[key] = AutoMovieArchetypePart.ref(name, key);
      pubSites[key] = AutoMovieArchetypePart.ref(name, key);
    }
    for (const [key, place] of Object.entries(member.ports ?? {})) {
      frames[name]![key] = placedPort(place);
      pubPorts[key] = AutoMovieArchetypePart.ref(name, key);
    }
    for (const [key, { at, turn, radius, width, material }] of Object.entries(member.treads ?? {})) {
      frames[name]![key] = placedPort({ at, turn });
      bands[key] = { at: AutoMovieArchetypePart.ref(name, key), axis: { joint: name }, coaxialGap: 0, coaxialAngle: 0, radius, interval: [0, width], material };
    }
  }
  for (const name of Object.keys(allMembers)) {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[name]!, contacts[name]!));
  }
  const assembly = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls,
    bands,
    rig: {
      ...(couplings.length > 0 ? { couplings } : {}),
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs,
          opposed: opposed.map((of) => ({ of })),
        }),
      ],
    },
    totalKg: S.mass,
  });
  return statedCounts(assembly, "body", {
    wheelSpokes: spokeCount(wheelSpokes),
    ...(rims ? { rimStays: { count: rimStays, least: 1, reason: "A stay holds the handrim to its wheel." } } : {}),
  });
}
