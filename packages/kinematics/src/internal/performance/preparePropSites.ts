import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieMotionHumanProp as Prop,
  IAutoMovieMotionHumanSheath as Sheath,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IFlightBody } from "../projectile-flight/IFlightBody";
import { flightBody } from "../projectile-flight/flightBody";
import { withoutValue } from "../query-answer/withoutValue";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { projectPropsInput } from "./projectPropsInput";
import type { IRetainedProps } from "./retainedProps";
import { stageSheath } from "./stageSheath";
import { wornOrigin } from "./wornOrigin";

export function preparePropSites(
  request: IAutoMovieCompilerRequest,
  snapshot: IPerformanceSnapshot,
): IAutoMovieResult<IRetainedProps, IAutoMovieCompilerFinding, null> {
  return preparePropSites.fromSlice(request, projectPropsInput(snapshot));
}

export namespace preparePropSites {
  export function fromSlice(
    request: IAutoMovieCompilerRequest,
    slice: projectPropsInput.ISlice,
  ): IAutoMovieResult<IRetainedProps, IAutoMovieCompilerFinding, null> {
    const { props, selection } = slice;
    const bodies = new Map<string, IFlightBody>();
    const spheres = new Map<string, NonNullable<IFlightBody["sphere"]>>();
    const stub = { props, selection } as IPerformanceSnapshot;
    // One run names the fault of every prop. A refused prop stages nothing more.
    const errors: IAutoMovieCompilerFinding[] = [];
    const refused = new Set<string>();
    function refuse(
      id: string,
      failure: IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding>,
    ): void {
      errors.push(...failure.errors);
      refused.add(id);
    }
    for (const id of slice.round ?? []) {
      const result = flightBody(stub, id, request);
      if (!result.success) {
        refuse(id, result);
        continue;
      }
      bodies.set(id, result.value);
      if (result.value.sphere) spheres.set(id, result.value.sphere);
    }
    const declarations = [...props];
    const participants = new Map<string, Prop>();
    const physical = new Set<string>(slice.physical);
    const taken = new Set<string>(slice.taken);
    const pickups = new Map<string, Set<string>>();
    for (const { entity, site } of slice.pickups) {
      let handles = pickups.get(entity);
      if (!handles) pickups.set(entity, handles = new Set());
      handles.add(site);
    }
    const sites = new Map<string, Map<string, Frame>>();
    const apertures = new Map<string, { width: number; height: number }>();
    const seatStations = new Map<string, Set<string>>();
    for (let index = 0; index < props.length; ++index) {
      const prop = props[index]!;
      const { id, subject, mounted, held, worn, mate } = prop;
      if (refused.has(id)) continue;
      let authorities = 0;
      if (mounted) ++authorities;
      if (held) ++authorities;
      if (worn) ++authorities;
      if (mate) ++authorities;
      if (prop.fixed) ++authorities;
      if (authorities > 1 ||
          (mate?.type === "socket" &&
            (mate.blade !== id ||
            mate.carrier === id))) {
        refuse(
          id,
          motionFailure(
            "motion.prop",
            "conflict",
            id,
            "a single placement authority",
            "The prop has incompatible initial attachments.",
            ["props", index],
          ),
        );
        continue;
      }
      if (!subject) {
        if (worn?.anchor !== undefined) refuse(id, motionFailure("motion.prop", "reference", worn.anchor,
          "a named affordance on a worn model", "The worn prop has no model.", ["props", index, "worn", "anchor"]));
        continue;
      }
      const model: IAutoMovieCompilerModel.ISource = subject.type === "reference"
        ? { target: subject.target, id: subject.id, scope: subject.scope }
        : {
            target: subject.type,
            id: subject.id,
            scope: [
              ...(selection.scope ?? []),
              { type: "performance", id: selection.id },
              { type: "prop", id },
            ],
          };
      const available = request.model.product(model, { type: "affordances" });
      if (!available.success) {
        refuse(id, withoutValue(available));
        continue;
      }
      const handles = pickups.get(id);
      const round = handles && !spheres.has(id) && available.value.some((
        site,
      ) =>
        handles.has(site.id) && site.kind === "handle" && site.symmetry === "round" && site.aperture);
      const solids = physical.has(id) || round
        ? request.model.product(model, { type: "solids" })
        : undefined;
      if (solids && !solids.success) {
        refuse(id, withoutValue(solids));
        continue;
      }
      let shapes: NonNullable<Prop["shapes"]>[number][] | undefined;
      if (solids) {
        shapes = [];
        for (const list of Object.values(solids.value))
          for (let i = 0; i < list.length; ++i) shapes.push(list[i]!);
      }
      participants.set(id, {
        subject: id,
        frame: prop.frame,
        points: prop.points,
        ...(shapes && { shapes }),
        affordances: available.value,
        worn: prop.worn,
        mounted: prop.mounted,
        held: prop.held,
        fixed: prop.fixed,
      });
      const frames = new Map<string, Frame>();
      const stationarySeatProp = !prop.fixed && !prop.held && !prop.worn && !prop.mounted && !prop.mate
        && !prop.tracks?.length && !prop.soft && !prop.softSpan && !taken.has(id);
      let seatNames: Set<string> | undefined;
      for (const item of available.value) {
        frames.set(item.id, {
          position: item.frame.translation,
          rotation: item.frame.rotation,
        });
        if (
          prop.fixed &&
          item.id === "mouth" &&
          item.kind === "aperture" &&
          item.width &&
          item.height
        )
          apertures.set(id, { width: item.width, height: item.height });
        if (stationarySeatProp && item.kind === "seat") {
          seatNames ??= new Set();
          seatNames.add(item.id);
          if (item.footrests) {
            for (const name of Object.values(item.footrests))
              if (name) seatNames.add(name);
          }
          if (item.handholds) {
            for (const name of Object.values(item.handholds))
              if (name) seatNames.add(name);
          }
        }
      }
      if (seatNames?.size) seatStations.set(id, seatNames);
      sites.set(id, frames);
      if (worn?.anchor !== undefined) {
        const anchor = frames.get(worn.anchor);
        if (!anchor) {
          refuse(
            id,
            motionFailure(
              "motion.prop",
              "reference",
              worn.anchor,
              "an affordance on the worn prop",
              "The attachment site does not exist.",
              ["props", index, "worn", "anchor"],
            ),
          );
          continue;
        }
        declarations[index] = { ...prop, worn: { subject: worn.subject, bone: worn.bone,
          offset: wornOrigin(worn.offset, anchor) } };
      }
    }
    const sheaths = new Map<string, Sheath.IStaging>();
    const occupied = new Set<string>();
    for (let index = 0; index < declarations.length; ++index) {
      const { mate, id } = declarations[index]!;
      if (
        mate?.type !== "socket" ||
        refused.has(id) ||
        refused.has(mate.carrier)
      )
        continue;
      if (occupied.has(mate.carrier)) {
        errors.push(...motionFailure("motion.prop", "conflict", mate.carrier,
          "one guide per carrier", "Two blades require the same slider.", ["props", index, "mate"]).errors);
        continue;
      }
      occupied.add(mate.carrier);
      const carrier = participants.get(mate.carrier);
      const blade = participants.get(id);
      const staged = carrier && blade && stageSheath(carrier, blade, mate);
      if (!staged) {
        errors.push(...motionFailure("motion.prop", "parameter", id,
          "a carrier mouth and a blade with an axial tip, handle and positive clearance",
          "Cannot stage the blade in its carrier.", ["props", index, "mate"]).errors);
        continue;
      }
      sheaths.set(id, staged);
      const frames = sites.get(mate.carrier)!;
      for (const item of staged.carrier.affordances!)
        if (!frames.has(item.id))
          frames.set(item.id, { position: item.frame.translation, rotation: item.frame.rotation });
    }
    if (errors.length) return { success: false, value: null, errors };
    const bearingCourses = slice.hasHeldSupport ? new Map() : undefined;
    return {
      success: true,
      value: {
        declarations,
        sites,
        bodies,
        spheres,
        sheaths,
        apertures,
        participants,
        bearingCourses,
        ...(seatStations.size ? { seatStations } : {}),
      },
    };
  }
}
