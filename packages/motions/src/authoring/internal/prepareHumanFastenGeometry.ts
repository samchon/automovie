import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export namespace prepareHumanFastenGeometry {
  const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const IDENTITY: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  /** A fixed fastener's two contact points and their shared straight stroke. */
  export interface IHumanFastenGeometry {
    subject: string;
    articulation: string;
    from: number;
    to: number;
    thumb: IAutoMovieVector3;
    index: IAutoMovieVector3;
    delta: IAutoMovieVector3;
    forward: IAutoMovieVector3;
    thumbSite: string;
    indexSite?: string;
  }

  /** Port the fixed button and zip admissions into the hand command. */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    fastener: IAutoMovieMotionHumanHand.IFastener,
    direction: "close" | "open",
    time: number,
    wrist: IAutoMovieVector3,
    touch: number,
  ): IHumanFastenGeometry {
    const thumbSite: IAutoMovieMotionFrameTargetSite =
      fastener.type === "zip" ? fastener.pull[0] : fastener.button;
    const axis: string = fastener.type === "zip"
      ? "fastener.pull"
      : "fastener.button";
    const subject: string | undefined = thumbSite.entity;
    if (subject === undefined)
      fastenAffordance(axis, thumbSite.site, "the fastener site needs a prop", "name its prop");
    const reader: IAutoMovieMotionHumanPropReader = fixedFastenProp(
      context,
      subject,
      axis,
    );
    const thumb: IAutoMovieAffordance = fastenSite(
      reader,
      thumbSite.site,
      axis,
    );
    const id: string | undefined = fastener.type === "zip"
      ? fastener.articulation
      : thumb.rides;
    const slider: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
      (site: IAutoMovieAffordance): boolean => site.id === id,
    );
    if (
      slider?.kind !== "slider" ||
      slider.rides !== undefined ||
      slider.follows !== undefined ||
      !(slider.travel !== undefined && slider.travel > 0) ||
      !(slider.parts?.length) ||
      thumb.rides !== slider.id ||
      thumb.follows !== undefined ||
      reader.prop.articulate === undefined
    )
      fastenAffordance(
        fastener.type === "zip" ? "fastener.articulation" : axis,
        id,
        "the moving face must ride an independent geometry slider with positive travel",
        "bind the fastener geometry and its working sites to the slider",
      );
    const min: number = -(slider.reverse ?? 0);
    const max: number = slider.travel;
    const from: number = reader.state?.(context.offset + time)?.[slider.id] ?? 0;
    // On the stock pouch increasing travel opens the coupled lips. The button
    // slider's upper stop is the fastened one.
    const to: number = fastener.type === "zip"
      ? (fastener.travel ?? (direction === "open" ? max : min))
      : direction === "close"
        ? max
        : min;
    if (to < min || to > max || from < min || from > max)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "fastener.travel",
        value: to < min || to > max ? to : from,
        feasible: { kind: "range", minimum: min, maximum: max, unit: "m" },
        reason: "the slider needs both travels within its stops",
        fix: "set its starting and ending travels within the slider's stops",
      });
    const deltaAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      slider.frame.rotation,
      X,
    );
    const initial: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      deltaAxis,
      from,
    );
    const localDelta: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      deltaAxis,
      to - from,
    );
    const frame: IAutoMovieRigidTransform = reader.frame(context.offset + time);
    const world: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(frame);
    const worldDirection: (direction: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.prepareDirection(frame);
    const first: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      thumb.frame.translation,
      initial,
    );
    const normal: IAutoMovieVector3 = outward(thumb);
    let opposite: IAutoMovieVector3;
    let indexSite: string | undefined;
    if (fastener.type === "zip") {
      // The former Operate.zip (154140829^, handling/internal/zip.ts) projects
      // both face normals onto the measured gap.
      // YKK specifies drawing the slider straight along the teeth.
      const target: IAutoMovieMotionFrameTargetSite = fastener.pull[1];
      if (target.entity !== subject || target.site === thumb.id)
        fastenAffordance(axis, fastener.pull, "the pull needs two distinct sites on one prop", "name its thumb and index faces");
      const index: IAutoMovieAffordance = fastenSite(reader, target.site, axis);
      const gap: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        thumb.frame.translation,
        index.frame.translation,
      );
      const width: number = AutoMovieEngineVector3.length(gap);
      if (
        index.rides !== slider.id ||
        index.follows !== undefined ||
        width <= touch ||
        AutoMovieEngineVector3.dot(gap, normal) < OPPOSITION * width ||
        AutoMovieEngineVector3.dot(gap, outward(index)) > -OPPOSITION * width
      )
        fastenAffordance(axis, fastener.pull, "the two pull faces must oppose along their gap and ride the same slider", "set each site's +Y outward along the line between the sites");
      opposite = AutoMovieEngineVector3.add(index.frame.translation, initial);
      indexSite = index.id;
    } else {
      const openingAxis: string = "fastener.opening";
      if (fastener.opening.entity !== reader.prop.subject)
        fastenAffordance(openingAxis, fastener.opening, "the opening must be on the button's prop", "name a stationary opening on the same prop");
      const opening: IAutoMovieAffordance = fastenSite(
        reader,
        fastener.opening.site,
        openingAxis,
      );
      const shapes: readonly IAutoMoviePhysicalShape[] = reader.prop.shapes?.filter(
        (shape: IAutoMoviePhysicalShape): boolean => slider.parts!.includes(shape.id),
      ) ?? [];
      const shape: IAutoMoviePhysicalShape | undefined = shapes.length === 1
        ? shapes[0]
        : undefined;
      if (fastener.opposite === undefined) {
        opposite = buttonOpposite(opening, shape, thumb, initial, localDelta, direction);
      } else {
        if (shape?.kind !== "box" || !(shape.halfExtents.y > 0 &&
            shape.halfExtents.y < Math.min(shape.halfExtents.x, shape.halfExtents.z)))
          fastenAffordance(axis, thumb.id, "the slider needs one flat box for the named button faces", "bind a box that is thinnest along its local Y to the slider");
        const index: IAutoMovieAffordance = flatButtonIndex(
          reader,
          fastener.opposite,
          slider,
          shape,
          thumb,
        );
        flatButtonOpening(
          reader,
          opening,
          shape,
          initial,
          localDelta,
          direction,
        );
        opposite = AutoMovieEngineVector3.add(index.frame.translation, initial);
        indexSite = index.id;
      }
      if (AutoMovieEngineVector3.dot(worldDirection(normal), AutoMovieEngineVector3.subtract(wrist, world(first))) <= touch)
        fastenAffordance(axis, thumb.id, "the button's working face points away from the approaching hand", "move the hand to the +Y side of the face");
    }
    return {
      subject,
      articulation: slider.id,
      from,
      to,
      thumb: world(first),
      index: world(opposite),
      delta: worldDirection(localDelta),
      forward: worldDirection(
        AutoMovieEngineQuaternion.rotateVector(thumb.frame.rotation, X),
      ),
      thumbSite: thumb.id,
      ...(indexSite === undefined ? {} : { indexSite }),
    };
  }

  /** Admit a stationary rigid prop for the straight, world-space stroke. */
  export function fixedFastenProp(
    context: IAutoMovieMotionHumanActionContext,
    subject: string,
    axis: string,
  ): IAutoMovieMotionHumanPropReader {
    const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
    const prop: IAutoMovieMotionHumanPropReader["prop"] = reader.prop;
    if (
      prop.fixed !== true ||
      prop.motion !== undefined ||
      prop.worn !== undefined ||
      prop.mounted !== undefined ||
      prop.soft !== undefined
    )
      fastenAffordance(axis, subject, "the fastener or brace must belong to a fixed rigid prop", "stage a fixed articulated fixture");
    return reader;
  }

  /** Read the named authored affordance. */
  export function fastenSite(reader: IAutoMovieMotionHumanPropReader, id: string, axis: string): IAutoMovieAffordance {
    const site: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
      (candidate: IAutoMovieAffordance): boolean => candidate.id === id,
    );
    return site ?? fastenAffordance(axis, id, "the prop has no affordance with this id", "name one of its affordances");
  }

  /** A missing or physically incompatible working site. */
  export function fastenAffordance(axis: string, value: unknown, reason: string, fix: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis,
      value,
      reason,
      fix,
    });
  }

  /**
   * Port Operate.button's swept sphere (0abc2f8ed^, handling/internal/button.ts)
   * to the circular aperture's +Y convention. The projection bounds the
   * entire segment, including parallel cloth faces between its endpoints.
   */
  function buttonOpposite(
    opening: IAutoMovieAffordance,
    shape: IAutoMoviePhysicalShape | undefined,
    thumb: IAutoMovieAffordance,
    initial: IAutoMovieVector3,
    delta: IAutoMovieVector3,
    direction: "close" | "open",
  ): IAutoMovieVector3 {
    const axis: string = "fastener.opening";
    if (opening.kind !== "circular-aperture" || !(opening.radius !== undefined && opening.radius > 0) || opening.rides !== undefined)
      fastenAffordance(axis, opening.id, "the button needs a fixed circular aperture with a positive radius", "declare the aperture with +Y toward the hand");
    const sphere: IAutoMoviePhysicalShapeSphere | undefined =
      shape?.kind === "sphere" ? shape : undefined;
    if (sphere === undefined || !(sphere.radius > 0))
      fastenAffordance("fastener.button", thumb.id, "the slider needs a spherical collider for the button", "bind one spherical button collider to the slider");
    const centre: IAutoMovieVector3 = sphere.transform.position;
    const radial: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      thumb.frame.translation,
      centre,
    );
    const normal: IAutoMovieVector3 = outward(thumb);
    const film: number = AutoMovieEngineFilmTolerance.RIGID;
    if (AutoMovieEngineVector3.distance(radial, AutoMovieEngineVector3.scale(normal, sphere.radius)) > film)
      fastenAffordance("fastener.button", thumb.id, "the working face must point outward from the button surface", "put the face at the sphere's radius along its +Y");
    const local: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(
      {
        position: opening.frame.translation,
        rotation: opening.frame.rotation,
      },
    );
    const start: IAutoMovieVector3 = local(
      AutoMovieEngineVector3.add(centre, initial),
    );
    const end: IAutoMovieVector3 = local(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(centre, initial),
        delta,
      ),
    );
    const front: IAutoMovieVector3 = direction === "close" ? end : start;
    const back: IAutoMovieVector3 = direction === "close" ? start : end;
    const needed: number = sphere.radius + Math.max(Math.hypot(start.x, start.z), Math.hypot(end.x, end.z));
    if (front.y < sphere.radius || back.y > -sphere.radius || needed > opening.radius + film)
      fastenAffordance(axis, needed, "the button's swept sphere must clear the aperture and reach both sides of its plane", "widen the opening or align and extend the slider through it");
    return AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.add(centre, initial),
      normal,
      -sphere.radius,
    );
  }

  /** Bind the two named face centres to the same rigid slider-owned box. */
  function flatButtonIndex(
    reader: IAutoMovieMotionHumanPropReader,
    target: IAutoMovieMotionFrameTargetSite,
    slider: IAutoMovieAffordance,
    box: IAutoMoviePhysicalShapeBox,
    thumb: IAutoMovieAffordance,
  ): IAutoMovieAffordance {
    const axis: string = "fastener.button";
    if (target.entity !== reader.prop.subject || target.site === thumb.id)
      fastenAffordance(axis, target, "the flat button needs distinct faces on the same prop", "name its opposite index face");
    const index: IAutoMovieAffordance = fastenSite(reader, target.site, axis);
    if (thumb.kind !== "surface" || index.kind !== "surface" || index.follows !== undefined ||
        index.rides !== slider.id || thumb.materialPart !== box.id || index.materialPart !== box.id)
      fastenAffordance(axis, target, "both faces must name the same box and ride its slider", "bind both surfaces to the slider's box part");
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      box.transform.rotation,
      UP,
    );
    const plus: boolean = AutoMovieEngineVector3.dot(outward(thumb), normal) >= 0;
    const anchor = AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(
      box,
    );
    for (const [face, sign] of [
      [thumb, plus ? 1 : -1],
      [index, plus ? -1 : 1],
    ] as const) {
      const out: IAutoMovieVector3 = AutoMovieEngineVector3.scale(normal, sign);
      if (AutoMovieEngineVector3.dot(outward(face), out) < OPPOSITION ||
          AutoMovieEngineVector3.distance(face.frame.translation, anchor(IDENTITY, out).point) >
            AutoMovieEngineFilmTolerance.REFINEMENT)
        fastenAffordance(axis, face.id, "the sites must point out from the centres of the two broad faces", "place them on the box's opposite local Y faces");
    }
    return index;
  }

  /** Bound the entire translated box in the rectangular aperture's frame. */
  function flatButtonOpening(
    reader: IAutoMovieMotionHumanPropReader,
    opening: IAutoMovieAffordance,
    box: IAutoMoviePhysicalShapeBox,
    initial: IAutoMovieVector3,
    delta: IAutoMovieVector3,
    direction: "close" | "open",
  ): void {
    const axis: string = "fastener.opening";
    const { width, height, materialPart }: IAutoMovieAffordance = opening;
    if (opening.kind !== "aperture" || !(width !== undefined && width > 0) ||
        !(height !== undefined && height > 0) || materialPart === undefined ||
        opening.rides !== undefined || opening.follows !== undefined ||
        reader.prop.affordances?.some((site: IAutoMovieAffordance): boolean => site.parts?.includes(materialPart) === true))
      fastenAffordance(axis, opening.id, "the flat button needs a stationary rectangular aperture on the placket material", "name the placket part and set the aperture's clear width and height");
    const inOpening: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.inverse(
      {
        position: opening.frame.translation,
        rotation: opening.frame.rotation,
      },
    );
    const turn = AutoMovieEngineRigidTransform.prepareDirection(inOpening);
    const start: IAutoMovieVector3 = turn(initial);
    const end: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      start,
      turn(delta),
    );
    const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(box)(inOpening);
    // The existing shape bounds give the extrema of the oriented box in slot
    // coordinates (cf. three.js 55ac1a2b, src/math/Box3.js, applyMatrix4).
    // Translation preserves the extrema, so each side's largest intrusion is
    // at an endpoint of the monotone slider stroke.
    const intrusion: number = Math.max(
      -width / 2 - min.x - Math.min(start.x, end.x),
      max.x + Math.max(start.x, end.x) - width / 2,
      -min.y - Math.min(start.y, end.y),
      max.y + Math.max(start.y, end.y) - height,
    );
    const front: number = direction === "close" ? end.z : start.z;
    const back: number = direction === "close" ? start.z : end.z;
    if (min.z + front < 0 || max.z + back > 0 || intrusion > AutoMovieEngineFilmTolerance.RIGID)
      fastenAffordance(axis, opening.id, "the translated box must clear the aperture and finish wholly on the other side", "align the button edgewise, widen the slot or extend the slider stroke");
  }

  /** The authored surface's outward +Y in the prop frame. */
  function outward(site: IAutoMovieAffordance): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(site.frame.rotation, UP);
  }

  /** Operate.zip's minimum projection of either unit normal onto the gap. */
  const OPPOSITION: number = 0.99;
}
