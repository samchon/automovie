import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IClosingHand } from "../finger-closure/IClosingHand";
import type { IClosingObstacle } from "../finger-closure/IClosingObstacle";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IBodyGeometry } from "../performance/IBodyGeometry";
import { digitChains } from "./digitChains";

/** A quarter turn about Z, which lays a capsule along the length of a handle. */
const LENGTHWISE = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } as const;

/**
 * Read the solids that a hand closes on at an instant, in the frame of the hand.
 *
 * On a person these are the segment that is held, the segments joined to it and,
 * on another hand, the fingers that already lie where they rest. A prop answers
 * with its own solids. One whose parts move, or that has none, answers with the
 * handle that it declares.
 *
 * @param props.wrist The hand bone in the world.
 * @param props.site The point of the thing that is held.
 * @param props.bone The segment of a person that is held, where the site does not name one.
 * @param props.rests Whether the fingers of a hand rest where they are read.
 * @returns Null without a solid that the hand can reach.
 */
export function gripObstacle(props: {
  readonly context: Pick<IGoalContext, "rigs" | "props">;
  readonly hand: IClosingHand;
  readonly wrist: Frame;
  readonly performer: string;
  readonly id: string;
  readonly site?: string;
  readonly bone?: Bone;
  readonly instant: Reader.IInstant;
  read(id: string): Reader.ISubject | undefined;
  rests(id: string, side: AutoMovieHumanSide): boolean;
}): IClosingObstacle | null {
  const { context: { rigs, props: { participants, drives, carrier } }, hand, wrist, performer, id, site, instant } = props;
  const local = Rigid.prepareRelative(wrist);
  const solids: Physics.SegmentDistance[] = [];
  const add = (shape: IAutoMoviePhysicalShape, frame: Frame): void => {
    const distance = Physics.preparePhysicalShapeSegmentDistance(shape)(local(frame));
    const origin = { x: 0, y: 0, z: 0 };
    if (distance(origin, origin) <= hand.reach) solids.push(distance);
  };
  const rig = rigs.get(id);
  if (rig) {
    const held: Bone | undefined = props.bone ?? (site === undefined ? undefined : rig.sites.get(site)?.bone);
    const geometry: IBodyGeometry | undefined = rig.geometry ?? rig.segments ?? rig.profile;
    const other: Reader.ISubject | undefined = props.read(id);
    if (!held || !geometry || !other?.bones || (id === performer && held === `${hand.side}Hand`)) return null;
    const fingers = (["left", "right"] as const).flatMap((side) =>
      Object.values(digitChains(side)).flat().map((bone) => [bone, side] as const));
    const sides: ReadonlyMap<string, AutoMovieHumanSide> = new Map(fingers);
    const world = Rigid.prepareCompose(other.root);
    for (const { bone, shapes } of geometry.segments) {
      const name = bone as Bone;
      const digit: AutoMovieHumanSide | undefined = sides.get(bone);
      const joined: boolean = digit !== undefined ? held === `${digit}Hand` && props.rests(id, digit)
        : name === held || rig.parents.get(name) === held || rig.parents.get(held) === name;
      const posed = joined ? other.bones[Index[name]] : undefined;
      if (posed) for (const shape of shapes) add(shape, world(Rigid.bone(posed)));
    }
  } else {
    const item = participants?.get(id);
    const handle = item?.affordances?.find((one) => one.id === site);
    const frame: Frame | undefined = item?.fixed ? item.frame : carrier?.(id, undefined, instant);
    if (frame && !drives?.has(id)) for (const shape of item?.shapes ?? []) add(shape, frame);
    const at: Frame | undefined = solids.length || !handle?.aperture ? undefined : carrier?.(id, site, instant);
    if (at) add({ id: handle!.id, material: "", kind: "capsule", radius: handle!.aperture! / 2,
      halfLength: Math.max(0, ((handle!.length ?? 0) - handle!.aperture!) / 2),
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: LENGTHWISE } }, at);
  }
  return solids.length ? {
    flesh: rig !== undefined,
    meets: () => true,
    distance: (a, b) => solids.reduce((least, read) => Math.min(least, read(a, b)), Infinity),
  } : null;
}
