import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanTarget } from "./AutoMovieMotionHumanTarget";
import { HumanCarriedCouplingFit } from "./HumanCarriedCouplingFit";
import { HumanCarriedCouplingLoad } from "./HumanCarriedCouplingLoad";
import { HumanCarriedCouplingPose } from "./HumanCarriedCouplingPose";
import { HumanCarriedCouplingSeat } from "./HumanCarriedCouplingSeat";
import type { HumanCarriedGripGaps } from "./HumanCarriedGripGaps";
import { HumanCarriedNeckClear } from "./HumanCarriedNeckClear";
import { HumanCarriedPitch } from "./HumanCarriedPitch";

/*
 * The solve of a body borne on others, the solver behind
 * `AutoMovieMotionHumanBearing.couple`: the key pose that rests the borne body
 * on the bearer, the contacts read on both key bodies, the bearing shares and
 * the capacity, in one record. The caller supplies the key and the grips; this
 * solver holds no table of named carries.
 */
export namespace HumanCarriedCouplingCouple {
  /*
   * The role names of the coupling.
   */
  export interface IRoles {
    /*
     * The first bearer's role name.
     */
    readonly BEARER: string;

    /*
     * The borne person's role name.
     */
    readonly BORNE: string;

    /*
     * The floor's role name, for a borne region resting on it.
     */
    readonly GROUND: string;

    /*
     * The optional second helper's role name.
     */
    readonly SECOND: string;
  }

  /*
   * One bearer's key: the borne body's row on it and the grips its hands may
   * take, the described one first.
   */
  export interface IKeyed {
    /*
     * The borne body's row on this bearer.
     */
    row: IAutoMovieMotionHumanCarried.IRow;

    /*
     * The borne regions the bearer's left and right hands hold: the described
     * grip first, then nearer ones in preference order.
     */
    grips: readonly Grip[];

    /*
     * Whether the borne body's lowest region also rests on the floor, as in a
     * drag.
     */
    ground: boolean;

    /*
     * The bearer's hands locked under the borne body, each carrying a borne
     * region on its palm, as in a hand seat; none when absent. With any, the
     * body rests on these palms alone and the row's resting regions are not
     * read (`HumanCarriedCouplingSeat`).
     */
    seats?: readonly HumanCarriedCouplingSeat.ISeat[];

    /*
     * Whether the body rests on the seat's palms alone, the row's resting
     * regions unread, as a hand seat does; with resting regions it rests on
     * both. False when absent.
     */
    onHands?: boolean;

    /*
     * The elbow's carrying flexion a seat's palms are placed at, degrees.
     */
    elbow?: number;
  }

  /*
   * A second helper on the borne body's other side: its body and its key.
   */
  export interface ISecond {
    /*
     * The second helper's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The borne body's key on the second helper.
     */
    keyed: IKeyed;
  }

  /*
   * The coupling of a borne body between its bearers, refused when a bearer
   * cannot balance the borne mass.
   * Parameter roles: The coupling's role names.
   * Parameter bearer: The first bearer's body.
   * Parameter borne: The borne body.
   * Parameter keyed: The borne body's key on the first bearer.
   * Parameter extra: Kilograms the borne person carries besides their body.
   * Parameter second: A second helper on the other side; none when absent.
   * Returns: The coupling, its key, holds and centre in the frame of the
   * bearer's bone the resting region rides on.
   * A `participant` refusal on `mass` with the feasible
   * borne mass, when no lean of the bearer balances it; a `reach` refusal on
   * `carry` when no bearer's stance and borne legs within their ranges bring
   * a held region within the bearer's arm (`HumanCarriedCouplingFit.fit`) by
   * any of the key's grips; a `parameter` refusal on `mass` for a negative
   * extra mass.
   */
  export function couple(
    roles: IRoles,
    bearer: IAutoMovieMotionHumanBody,
    borne: IAutoMovieMotionHumanBody,
    keyed: IKeyed,
    extra: number = 0,
    second?: ISecond,
  ): IAutoMovieMotionCoupling {
    const row: IAutoMovieMotionHumanCarried.IRow = keyed.row;
    if (extra < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "mass",
        value: extra,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "kg" },
        reason: "a borne person carries no negative mass",
        fix: "give the mass they carry, or none",
      });
    // A lone bearer's stance and the borne legs are fitted so its arms
    // reach the holds; a second helper keeps both bearers upright. The
    // described grip is taken where it reaches, a nearer one only where it
    // does not, so a later grip costs a fit only when an earlier one missed.
    const grips: readonly Grip[] = keyed.grips;
    // A hand seat rests the body on the bearers' locked hands, touching
    // neither trunk, so nothing is fitted and both bearers stand upright.
    const seats: readonly HumanCarriedCouplingSeat.ISeat[] = keyed.seats ?? [];
    const seated: boolean = seats.length > 0 && keyed.onHands === true;
    const elbow: number = keyed.elbow ?? 90;
    const secondBones: Bones | undefined =
      second === undefined
        ? undefined
        : HumanCarriedCouplingPose.stood(second.body, { incline: 0, depth: 0 });
    const planted: HumanCarriedGripGaps.IPlantedContact | undefined =
      second === undefined || seated
        ? undefined
        : {
            region: second.keyed.row.mine,
            height: HumanCarriedCouplingPose.region(
              second.body,
              secondBones!,
              second.keyed.row.theirs,
            ).y,
          };
    // The grips are the carry's candidates in its order, each tested for
    // feasibility by the bearer's fit, and the first feasible one is held
    // (`AutoMovieMotionHumanTarget.feasible`, Miller and Allen 2004).
    const chosen: IGripFit = seated
      ? {
          read: HumanCarriedCouplingSeat.read(bearer, borne, row, seats, elbow),
          held: [null, null],
        }
      : AutoMovieMotionHumanTarget.feasible<Grip, IGripFit>({
          candidates: grips,
          test: (grip: Grip): IGripFit => ({
            read: HumanCarriedCouplingFit.read(
              bearer,
              borne,
              row,
              keyed.grips[0]!,
              second === undefined,
              grip,
              planted,
            ),
            held: grip,
          }),
        });
    // The borne body is pitched forward over its supports where its centre
    // lies behind all of them (`HumanCarriedPitch`), and then its pelvis set
    // back off the bearer's neck where the pitched key rests it there
    // (`HumanCarriedNeckClear`).
    const {
      read: { fit, mine, theirs },
      held,
    }: IGripFit = seated
      ? chosen
      : {
          ...chosen,
          read: HumanCarriedNeckClear(
            bearer,
            borne,
            HumanCarriedPitch(borne, row, chosen.held, chosen.read),
          ),
        };
    // The key frame is the bone the resting region rides on, so the borne
    // body goes with that bone wherever the bearer's action takes it.
    const anchor: AutoMovieHumanoidBone = HumanCarriedCouplingPose.anchor(
      bearer,
      seated ? SEAT_ANCHOR : row.theirs,
    );
    const anchored: IAutoMovieResolvedBone = theirs.get(anchor)!;
    const keyPosture: IAutoMovieMotionHumanPosture =
      HumanCarriedCouplingPose.key(row, fit.legs);
    const keyHeading: IAutoMovieQuaternion = humanPostureHeading(keyPosture);
    const root: IAutoMovieVector3 = fit.place({ x: 0, y: 0, z: 0 });
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      anchored.worldRotation,
    );
    function local(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, anchored.worldPosition),
      );
    }

    // A second helper stands where its side's region meets the borne
    // body's region on that side, facing as the first does.
    const besides: IBearingSide[] = [
      {
        role: roles.BEARER,
        row,
        held,
        seats: seats.map(
          (seat: HumanCarriedCouplingSeat.ISeat): ISeated =>
            seated
              ? {
                  ...seat,
                  point: HumanCarriedCouplingSeat.reach(
                    bearer,
                    seat.hand,
                    elbow,
                  ),
                }
              : seat,
        ),
      },
    ];
    const bearers: Record<string, IAutoMovieMotionCoupling.IBearerFrame> = {};
    if (second !== undefined && seated) {
      // A second seat bearer stands turned to its key's heading about the
      // borne body, its palms under the regions its locks carry.
      const own: readonly HumanCarriedCouplingSeat.ISeat[] =
        second.keyed.seats ?? [];
      const placed: {
        rotation: IAutoMovieQuaternion;
        position: IAutoMovieVector3;
      } = HumanCarriedCouplingSeat.stand(
        second.body,
        own.map(
          (seat: HumanCarriedCouplingSeat.ISeat): IAutoMovieVector3 =>
            fit.place(HumanCarriedCouplingPose.region(borne, mine, seat.at)),
        ),
        own,
        row.turn - second.keyed.row.turn,
        elbow,
      );
      const bone: AutoMovieHumanoidBone = HumanCarriedCouplingPose.anchor(
        second.body,
        SEAT_ANCHOR,
      );
      const at: IAutoMovieResolvedBone = secondBones!.get(bone)!;
      bearers[roles.SECOND] = {
        position: local(
          AutoMovieEngineVector3.add(
            placed.position,
            AutoMovieEngineQuaternion.rotateVector(
              placed.rotation,
              at.worldPosition,
            ),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            inverse,
            AutoMovieEngineQuaternion.multiply(
              placed.rotation,
              at.worldRotation,
            ),
          ),
        ),
        anchor: bone,
      };
      besides.push({
        role: roles.SECOND,
        row: second.keyed.row,
        held: [null, null],
        seats: own.map(
          (seat: HumanCarriedCouplingSeat.ISeat): ISeated => ({
            ...seat,
            point: AutoMovieEngineVector3.add(
              placed.position,
              AutoMovieEngineQuaternion.rotateVector(
                placed.rotation,
                HumanCarriedCouplingSeat.reach(second.body, seat.hand, elbow),
              ),
            ),
          }),
        ),
      });
    } else if (second !== undefined) {
      const still: Bones = secondBones!;
      const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        fit.place(
          HumanCarriedCouplingPose.region(borne, mine, second.keyed.row.mine),
        ),
        HumanCarriedCouplingPose.region(
          second.body,
          still,
          second.keyed.row.theirs,
        ),
      );
      const own: AutoMovieHumanoidBone = HumanCarriedCouplingPose.anchor(
        second.body,
        second.keyed.row.theirs,
      );
      const bone: IAutoMovieResolvedBone = still.get(own)!;
      bearers[roles.SECOND] = {
        position: local(AutoMovieEngineVector3.add(bone.worldPosition, shift)),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(inverse, bone.worldRotation),
        ),
        anchor: own,
      };
      // The second helper stands upright where it is placed, so its grip is
      // the first of its carry's whose every held region lies within its
      // arm there (`HumanCarriedCouplingFit.gap`), or the described one.
      // Bound after narrowing: the hoisted `reaches` below reads it.
      const helper: ISecond = second;
      function reaches(grip: Grip): boolean {
        return SIDES.every(
          (hand: AutoMovieHumanSide, index: number): boolean => {
            const region: HeldRegion =
              helper.keyed.row.holds[index] === null
                ? null
                : (grip[index] ?? null);
            if (region === null) return true;
            const surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
              borne.surfaces.regions[region];
            const place: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
              AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
                surface,
                mine.get(surface.bone)!,
              );
            const fingers: IAutoMovieVector3 | undefined =
              helper.keyed.row.holds[index]?.fingers;
            return (
              HumanCarriedCouplingFit.gap(
                helper.body,
                still,
                hand,
                {
                  point: AutoMovieEngineVector3.subtract(
                    fit.place(place.point),
                    shift,
                  ),
                  normal: AutoMovieEngineQuaternion.rotateVector(
                    fit.turn,
                    place.normal,
                  ),
                  ...(fingers === undefined
                    ? {}
                    : {
                        forward: AutoMovieEngineQuaternion.rotateVector(
                          fit.turn,
                          AutoMovieEngineQuaternion.rotateVector(
                            mine.get(surface.bone)!.worldRotation,
                            fingers,
                          ),
                        ),
                      }),
                },
                helper.keyed.row.holds[index]?.shape,
              ) <= 0
            );
          },
        );
      }
      const options: readonly Grip[] = second.keyed.grips;
      // A keyed role always lists at least one grip.
      const first: Grip = options[0]!;
      besides.push({
        role: roles.SECOND,
        row: second.keyed.row,
        held: options.find(reaches) ?? first,
        seats: second.keyed.seats ?? [],
      });
    }

    // The contacts: each bearer's resting region, which a lift held at the
    // arms' reach leaves in the air (`IRow.rise`), its palms under the held
    // regions, and the clinging hands.
    const bearing: IBearingContact[] = [];
    for (const side of besides) {
      // A seat's locked palms carry their regions, at the palms themselves.
      for (const seat of side.seats)
        bearing.push({
          role: side.role,
          region: seat.at,
          on: seat.hand === "left" ? "palmLeft" : "palmRight",
          point: seat.point,
        });
      if (seated) continue;
      if ((side.row.rise ?? 0) <= 0)
        bearing.push({
          role: side.role,
          region: side.row.mine,
          on: side.row.theirs,
        });
      SIDES.forEach((hand: AutoMovieHumanSide, index: number): void => {
        const held: HeldRegion =
          side.row.holds[index] === null ? null : (side.held[index] ?? null);
        if (held !== null)
          bearing.push({
            role: side.role,
            region: held,
            on: hand === "left" ? "palmLeft" : "palmRight",
          });
      });
    }
    const model: IAutoMovieResolveCenterOfMass.IModel = borne.massModel;
    const centre: IAutoMovieVector3 = fit.place(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(model, mine),
    );

    // A drag (`HumanCarriedDrag.CARRIES`, its names the declared union
    // `IAutoMovieMotionHumanCarriedDrag.Name`) leaves the dragged body's lowest
    // region on the floor, which bears its share of the weight with the
    // dragger's contacts.
    if (keyed.ground) {
      let lowest: HeldRegion = null;
      let height: number = Number.POSITIVE_INFINITY;
      for (const name of Object.keys(
        borne.surfaces.regions,
      ) as AutoMovieHumanoidRegion[]) {
        const y: number = fit.place(
          HumanCarriedCouplingPose.region(borne, mine, name),
        ).y;
        if (y < height) {
          height = y;
          lowest = name;
        }
      }
      if (lowest !== null)
        bearing.push({ role: roles.GROUND, region: lowest, on: lowest });
    }
    // The clinging hands bear their share with the resting regions and the
    // palms under the held ones: each is a point support at its palm in the
    // same statics (`HumanCarriedCouplingLoad.shares`), so a borne centre
    // that lies ahead of the seat is balanced by the hands that hold on,
    // not put on the seat alone.
    const clinging: IClingContact[] = besides.flatMap(
      (side: IBearingSide): IClingContact[] =>
        SIDES.flatMap(
          (hand: AutoMovieHumanSide, index: number): IClingContact[] => {
            const cling: HeldRegion = side.row.clings[index] ?? null;
            return cling === null ? [] : [{ role: side.role, hand, cling }];
          },
        ),
    );
    function palmOf(hand: AutoMovieHumanSide): AutoMovieHumanoidRegion {
      return hand === "left" ? "palmLeft" : "palmRight";
    }
    const points: IAutoMovieVector3[] = [
      ...bearing.map(
        (b: IBearingContact): IAutoMovieVector3 =>
          b.point ??
          fit.place(HumanCarriedCouplingPose.region(borne, mine, b.region)),
      ),
      // A clinging palm presses where it clings, on the first bearer's
      // region (its goal there), not where the key's arm happens to hang.
      ...clinging.map(
        (c: IClingContact): IAutoMovieVector3 =>
          c.role === roles.BEARER
            ? HumanCarriedCouplingPose.region(bearer, theirs, c.cling)
            : fit.place(
                HumanCarriedCouplingPose.region(borne, mine, palmOf(c.hand)),
              ),
      ),
    ];
    const loads: number[] = HumanCarriedCouplingLoad.shares(points, centre);
    const contacts: IAutoMovieMotionCoupling.IContact[] = bearing.map(
      (
        b: IBearingContact,
        index: number,
      ): IAutoMovieMotionCoupling.IContact => ({
        part: part(borne, b.region),
        region: b.region,
        on: { role: b.role, region: b.on },
        kind: "bear",
        load: loads[index]!,
        at: local(points[index]!),
      }),
    );
    clinging.forEach((c: IClingContact, k: number): void => {
      const index: number = bearing.length + k;
      contacts.push({
        part: c.hand === "left" ? "leftHand" : "rightHand",
        region: palmOf(c.hand),
        on: { role: c.role, region: c.cling },
        kind: "grip",
        load: loads[index]!,
        at: local(points[index]!),
      });
    });
    const coupling: IAutoMovieMotionCoupling = {
      bearer: roles.BEARER,
      borne: roles.BORNE,
      contacts,
      mass: model.mass + extra,
      centre: local(centre),
      anchor,
      key: {
        position: local(root),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            inverse,
            AutoMovieEngineQuaternion.multiply(fit.turn, keyHeading),
          ),
        ),
        legs: fit.legs,
        stance: fit.stance,
      },
      ...(second === undefined ? {} : { bearers }),
    };
    HumanCarriedCouplingLoad.bearable(bearer, coupling, roles.BEARER, theirs);
    if (second !== undefined)
      HumanCarriedCouplingLoad.bearable(
        second.body,
        coupling,
        roles.SECOND,
        secondBones,
      );
    return coupling;
  }

  /*
   * The contact window part a region's bone belongs to.
   */
  function part(
    body: IAutoMovieMotionHumanBody,
    name: AutoMovieHumanoidRegion,
  ): IAutoMovieMotionHumanContactWindow["part"] {
    const bone: AutoMovieHumanoidBone = body.surfaces.regions[name].bone;
    const limb: IAutoMovieMotionHumanContactWindow["part"] | undefined = (
      {
        leftHand: "leftHand",
        rightHand: "rightHand",
        leftFoot: "leftFoot",
        rightFoot: "rightFoot",
        leftUpperArm: "leftUpperArm",
        rightUpperArm: "rightUpperArm",
        leftLowerArm: "leftLowerArm",
        rightLowerArm: "rightLowerArm",
        leftUpperLeg: "leftUpperLeg",
        rightUpperLeg: "rightUpperLeg",
        leftLowerLeg: "leftLowerLeg",
        rightLowerLeg: "rightLowerLeg",
      } as Partial<
        Record<
          AutoMovieHumanoidBone,
          IAutoMovieMotionHumanContactWindow["part"]
        >
      >
    )[bone];
    return limb ?? (bone === "hips" ? "seat" : "back");
  }
}

/*
 * Bearer and borne region pairs follow the row's left-to-right order.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * The borne regions held by the bearer's left and right hands.
 */
type Grip = Parameters<typeof HumanCarriedCouplingFit.read>[3];

/*
 * A borne region a hand holds, or no grip for that hand.
 */
type HeldRegion = Grip[number];

/*
 * A reachable placement and the grip its reach was checked against.
 */
interface IGripFit {
  read: HumanCarriedCouplingFit.IRead;
  held: Grip;
}

/*
 * The contacts contributed by one bearer.
 */
interface IBearingSide {
  role: string;
  row: IAutoMovieMotionHumanCarried.IRow;
  held: Grip;
  seats: readonly ISeated[];
}

/*
 * A seat lock with its palm's place, world metres with the first bearer at
 * the origin.
 */
interface ISeated extends HumanCarriedCouplingSeat.ISeat {
  // On a hand seat, where the palm carries; otherwise the placed region.
  point?: IAutoMovieVector3;
}

/*
 * A borne region and the surface it bears on.
 */
interface IBearingContact {
  role: string;
  region: AutoMovieHumanoidRegion;
  on: AutoMovieHumanoidRegion;
  // Where the support is, when not at the placed borne region.
  point?: IAutoMovieVector3;
}

/*
 * The bearer region whose bone a hand seat's borne body rides: the trunk the
 * locked arms hang from.
 */
const SEAT_ANCHOR: AutoMovieHumanoidRegion = "sternum";

/*
 * A borne hand that clings to a bearer: the bearer's role, the hand and the
 * bearer's region it holds.
 */
interface IClingContact {
  role: string;
  hand: AutoMovieHumanSide;
  cling: AutoMovieHumanoidRegion;
}

/*
 * The key stance's actual resolved bearing frames.
 */
type Bones = HumanCarriedCouplingFit.IRead["theirs"];
