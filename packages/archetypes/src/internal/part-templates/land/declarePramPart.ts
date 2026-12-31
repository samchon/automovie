import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePram } from "../../../models/vehicles/land/AutoMovieArchetypePram";
import { PRAM_REFERENCE } from "../../vehicle-structures/PRAM_REFERENCE";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { braking } from "../mechanism/braking";
import { caseSolids } from "../mechanism/caseSolids";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { prefixed } from "../mechanism/prefixed";
import { rollingWheel } from "../mechanism/rollingWheel";
import { sized } from "../mechanism/sized";
import { spokeCount } from "../mechanism/spokeCount";
import { times } from "../mechanism/times";
import { foldingHood } from "./foldingHood";

/**
 * The published mass by estimated weights, against that of the frame with the rims, which is 1.
 */
const FLOOR = heft(0.2);
const WALL = heft(0.1);
const TYRE = heft(0.08);
const GORE = 0.05;

/** Both sides of the pram, `+X` its left. */
const SIDES = [["Left", 1], ["Right", -1]] as const;

/** Declare a pram on its four wheels, pushed toward `+Z` by the bar at its back. */
export function declarePramPart(params: AutoMovieArchetypePram.IPartParams = {}): IAutoMoviePartAssembly {
  const { frontWheels = "swivel", hood, brake, build, spokes = 8, drawings, ...stated } = params;
  const form: AutoMovieArchetypePram.IBuild = { ...AutoMovieArchetypePram.BUILD, ...build };
  const free: boolean = frontWheels === "swivel";
  const size = sized<AutoMovieArchetypePram.Dimension>(
    { ...PRAM_REFERENCE, ...middled(AutoMovieArchetypePram.BANDS), ...AutoMovieArchetypePram.REFERENCE },
    stated,
  );
  const { width, depth, floor, reach, grip, wall, wheelWidth, handleHeight } = size;
  const frontRadius: PartMeasure = times(0.5, size.frontWheelDiameter);
  const rearRadius: PartMeasure = times(0.5, size.rearWheelDiameter);
  const tube: PartMeasure = times(0.5, grip);
  // The whole length runs from the back of the push bar over its reach and the bassinet to the
  // front wheels, whose axle lies under the front of the bassinet.
  const bed: PartMeasure = minus(size.length, reach, frontRadius, tube);
  const front: PartMeasure = times(0.5, bed);
  const back: PartMeasure = times(-0.5, bed);
  // The bassinet is as wide as between the wheels, and the rods of the push bar narrower.
  const across: PartMeasure = minus(width, times(2, wheelWidth));
  const rods: PartMeasure = minus(across, grip, times(2, form.beside));
  const middle: PartMeasure = times(0.5, minus(width, wheelWidth));
  const under: PartMeasure = plus(size.rearWheelDiameter, size.clearance);
  const bedded: PartMeasure = plus(under, floor);
  const rim: PartMeasure = plus(under, depth);
  const side: PartMeasure = times(0.5, across);
  // A trailing wheel's crown passes over it to the pin about which it turns.
  const crown: PartMeasure = plus(size.frontWheelDiameter, form.beside, tube);
  const pinned: PartMeasure = plus(front, size.castorTrail);
  const head: PartMeasure = plus(crown, times(form.head, tube));

  const rod = (from: PartPoint, to: PartPoint): IPartSolid =>
    barSolid("aluminium", [tube, 0], from, to, BY_VOLUME);
  /** A rod across the pram, as far to either side. */
  const crossing = (half: PartMeasure, y: PartMeasure, z: PartMeasure): IPartSolid =>
    rod([times(-1, half), y, z], [half, y, z]);
  const wheel = (centre: PartPoint, radius: PartMeasure) => ({
    centre,
    radius,
    build: {
      width: wheelWidth,
      tyre: size.tyreDepth,
      rim: size.wheelRim,
      hub: plus(tube, form.hub),
      hubLength: wheelWidth,
      axle: tube,
      spoke: times(0.5, size.spokeDiameter),
      spokes,
    },
    materials: { tyre: "rubber", rim: "nylon", spoke: "nylon" } as const,
    weights: { tyre: TYRE.weight, rim: BY_VOLUME.weight, spoke: BY_VOLUME.weight },
  });

  const solids: Record<string, IPartSolid> = {
    bassinet: blockSolid(
      "foamRubber",
      [times(-1, side), under, back],
      [side, bedded, front],
      FLOOR,
    ),
    backAxle: crossing(middle, rearRadius, back),
    ...(free ? {} : { frontAxle: crossing(middle, frontRadius, front) }),
    pushBar: crossing(times(0.5, rods), handleHeight, minus(back, reach)),
    ...prefixed(
      "wall",
      caseSolids(
        "foamRubber",
        [times(-1, side), bedded, back],
        [side, rim, front],
        wall,
        ["left", "right", "back", "front"],
        WALL,
      ),
    ),
  };
  const members: Record<string, IPartMember> = {};
  for (const [name, sign] of SIDES) {
    const inside: PartMeasure = product(times(0.5, sign), rods);
    const over: PartMeasure = times(sign, middle);
    const corner: PartMeasure = times(sign, minus(side, wall));
    solids[`pushRod${name}`] = rod([corner, rim, back], [inside, handleHeight, minus(back, reach)]);
    solids[`back${name}Leg`] = rod([inside, rearRadius, back], [corner, under, plus(back, wall)]);
    // A leg stands on the axle, or on the pin over a wheel that turns.
    solids[`front${name}Leg`] = rod(
      free ? [over, head, pinned] : [inside, frontRadius, front],
      [corner, under, minus(front, wall)],
    );
    const pin: string = `front${name}Swivel`;
    // One arm inside each front wheel carries its axle and turns with it.
    if (free)
      members[pin] = {
        joint: { type: "hinge", at: [over, crown, pinned], turn: facing("+y"), range: "endless" },
        solids: {
          stub: rod([inside, frontRadius, front], [over, frontRadius, front]),
          arm: rod([inside, frontRadius, front], [inside, crown, front]),
          crown: rod([inside, crown, front], [over, crown, pinned]),
          pin: rod([over, crown, pinned], [over, head, pinned]),
        },
      };
    Object.assign(
      members,
      rollingWheel(
        `front${name}Spin`,
        wheel([over, frontRadius, front], frontRadius),
        free ? pin : undefined,
      ),
      rollingWheel(`back${name}Spin`, wheel([over, rearRadius, back], rearRadius)),
    );
  }

  const upward = facing("+y");
  const inner = (whole: PartMeasure): PartMeasure => minus(whole, times(2, wall));
  const sites: Record<string, IPartContact> = {
    grip: gripContact(rods, tube, [0, handleHeight, minus(back, reach)], upward),
    bassinet: padContact([inner(across), inner(bed)], [0, bedded, 0], upward),
    // Beside the middle, where the pedal of a brake stands.
    axleStep: pointContact([times(0.25, rods), plus(rearRadius, tube), back], upward),
  };
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
  if (hood !== undefined) {
    const line: PartPoint = [0, rim, minus(front, hood.radius)];
    const folding = foldingHood(hood, line, across, "+z", GORE);
    solids.hoodFoot = folding.foot;
    Object.assign(members, folding.members);
    couplings.push(...folding.couplings);
  }
  if (brake !== undefined) {
    const { travel, pedalLength, pedalWidth } = brake;
    // The pedal reaches back from the middle of the rear axle, and its free end goes down.
    const pedalled: PartMeasure = minus(back, tube, times(0.5, pedalLength));
    members.brake = {
      joint: {
        type: "hinge",
        at: [0, rearRadius, back],
        turn: facing("-x", "-z"),
        range: [0, travel],
        home: 0,
      },
      solids: {
        lever: boxSolid(
          "nylon",
          [pedalWidth, form.pedal, pedalLength],
          [0, rearRadius, pedalled],
          BY_VOLUME,
        ),
      },
      sites: {
        brakePedal: padContact(
          [pedalWidth, pedalLength],
          [0, plus(rearRadius, times(0.5, form.pedal)), pedalled],
          upward,
        ),
      },
    };
    for (const spin of ["backLeftSpin", "backRightSpin"])
      couplings.push(braking(spin, "brake", product(form.hold, travel)));
  }
  return declareMechanismPart({
    members: { body: { solids, sites }, ...members },
    couplings,
    pairs: [
      ["frontLeftSpin", "frontRightSpin"],
      ["backLeftSpin", "backRightSpin"],
      ...(free ? ([["frontLeftSwivel", "frontRightSwivel"]] as const) : []),
    ],
    opposed: free ? ["frontLeftSwivel", "frontRightSwivel"] : [],
    counts: { spokes: spokeCount(spokes) },
    totalKg: size.mass,
    drawings,
  });
}
