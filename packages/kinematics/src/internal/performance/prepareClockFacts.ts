import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieAffordance, IAutoMovieCompilerFinding, IAutoMovieCompilerRequest, IAutoMovieModelProducts, IAutoMovieResult } from "@automovie/interface";

import { prepareDriveModel } from "../human-drive/prepareDriveModel";
import { hingeArm } from "../human-hand/hingeArm";
import { humanSocket } from "./humanSocket";
import { carrierGeometry } from "./carrierGeometry";
import { clockHold } from "./clockHold";
import type { IClockAttachment } from "./IClockAttachment";
import type { IClockFacts } from "./IClockFacts";
import { stageSheath } from "./stageSheath";
import type { clockSources } from "./clockSources";
import { motionFailure } from "../motion/motionFailure";

export function prepareClockFacts(
  request: IAutoMovieCompilerRequest,
  sources: ReturnType<typeof clockSources>,
): IAutoMovieResult<IClockFacts, IAutoMovieCompilerFinding, null> {
  const measures: IClockFacts["measures"][number][] = [];
  const withers: Record<string, number> = {};
  for (const [key, model] of sources.animals) {
    const dimensions = request.model.product(model, { type: "dimensions" });
    if (!dimensions.success) return dimensions;
    const height = dimensions.value.withersHeight;
    if (height === undefined || height <= 0)
      return motionFailure("motion.gait", "parameter", model.id, "a positive withers height",
        "A scaled gait requires the animal's measured withers height.");
    withers[key] = height;
  }
  const bars: NonNullable<IClockFacts["bars"]>[number][] = [];
  const balances: NonNullable<IClockFacts["balances"]>[number][] = [];
  for (const { actor, id, scope, bar, response, sockets, tumble, posed } of sources.people) {
    if (!bar && !response && !sockets.length && !tumble && !posed) continue;
    const source = { target: "human" as const, id, scope };
    let body: IAutoMovieModelProducts.IHumanSegments | undefined;
    if (response) {
      const profile = request.model.product(source, { type: "humanSegments" });
      if (!profile.success) return profile;
      body = profile.value;
      // Pinocchio b4a22836 center-of-mass.hxx:146-199, unittest/com.cpp:34-66.
      // The physical segments already carry the neutral standing transforms.
      const { segments } = profile.value;
      const left = segments.find((item) => item.bone === "leftFoot");
      const right = segments.find((item) => item.bone === "rightFoot");
      if (!left || !right) return motionFailure("motion.answerForce", "reference", actor,
        "two measured ankle frames", "The standing body lacks a foot.");
      let total = { x: 0, y: 0, z: 0 };
      for (const segment of segments)
        total = V.addScaled(total, Rigid.preparePoint(segment.neutral)(segment.centerOfMass), segment.mass);
      balances.push({ actor, mass: profile.value.mass,
        center: V.scale(total, 1 / profile.value.mass),
        left: left.neutral.position, right: right.neutral.position });
    }
    if (!bar && !sockets.length && !tumble && !posed) continue;
    const humanoid = request.model.product(source, { type: "humanoid" });
    if (!humanoid.success) return humanoid;
    const sites = [];
    const needed = new Set(sockets);
    if (bar) needed.add("gripLeft").add("gripRight");
    for (const site of needed) {
      const socket = request.model.product(source, { type: "humanoidSite", site });
      if (!socket.success) return socket;
      sites.push({ name: site, ...humanSocket(socket.value) });
    }
    const { skeleton } = humanoid.value;
    if (tumble) {
      const solids = request.model.product(source, { type: "solids" });
      if (!solids.success) return solids;
      const geometry = carrierGeometry(new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])), solids.value);
      if (!geometry) return motionFailure("motion.tumble", "reference", actor,
        "solids bound to the rolling skeleton", "The floor envelope has an unknown carrier.");
      bars.push({ actor, skeleton, sites, geometry, ...(body && { segments: body }) });
    } else bars.push({ actor, skeleton, sites, ...(body && { segments: body }) });
  }
  const stations: IClockFacts["stations"][number][] = [];
  for (const { actor, id, scope, dimensions } of sources.people) for (const name of dimensions) {
    const value = request.model.product({ target: "human", id, scope }, { type: "bodyMeasure", name });
    if (!value.success) return value;
    measures.push({ actor, name, value: value.value });
  }
  const hinges: NonNullable<IClockFacts["hinges"]>[number][] = [];
  const targets: NonNullable<IClockFacts["targets"]>[number][] = [];
  const attachments: IClockAttachment[] = [];
  for (const { id, frame, model, sites: selected, allSites, fixed, targets: aimed, travels, hold, sheath } of sources.props) {
    // `frame` places only a prop that nothing carries.
    const carried = !fixed && !!(hold.held || hold.worn || hold.mounted || hold.mate);
    if (fixed) stations.push({ id, frame });
    if (!carried && aimed.includes(undefined)) targets.push({ id, frame, fixed });
    if (!model || (!selected.length && !allSites)) {
      const placed = carried ? clockHold(hold, []) : undefined;
      if (placed) attachments.push({ id, hold: placed, sites: [] });
      continue;
    }
    const sites = request.model.product(model, { type: "affordances" });
    if (!sites.success) return sites;
    let affordances: readonly IAutoMovieAffordance[] = sites.value;
    if (travels && Object.keys(travels).length) {
      // The lid of a staged laptop is where its entered angle puts it, as in playback.
      const driven = prepareDriveModel(request.model, model);
      if (!driven.success) return driven;
      const state = Object.fromEntries(Object.entries(travels).flatMap(([joint, travel]) =>
        travel === undefined ? [] : [[joint, [travel]]]));
      affordances = affordances.flatMap((site) => {
        const posed = driven.value.site(site.id, state, { position: V.create(), rotation: Q.identity() });
        return posed ? [{ ...site, frame: Transform.of(posed.position, posed.rotation) }] : [];
      });
    }
    if (sheath) {
      const blade = request.model.product(sheath.blade, { type: "affordances" });
      if (!blade.success) return blade;
      const staged = stageSheath({ subject: id, frame, points: {}, affordances: sites.value },
        { subject: sheath.seat.blade, frame, points: {}, affordances: blade.value }, sheath.seat);
      if (staged) affordances = staged.carrier.affordances!.map((site) => site.id === staged.sheath.slide
        ? { ...site, rides: staged.sheath.slider } : site);
    }
    const loaded = sources.hinges.find((item) => item.id === id);
    if (loaded) {
      const joints = request.model.product(model, { type: "joints" });
      if (!joints.success) return joints;
      for (const site of sites.value) if (loaded.sites.includes(site.id)) {
        const arm = hingeArm(joints.value, site);
        if (arm) hinges.push({ id, site: site.id, radius: arm.radius });
      }
    }
    if (carried) {
      const local = affordances.filter((site) => selected.includes(site.id)).map((site) => ({
        id: site.id, frame: { position: site.frame.translation, rotation: site.frame.rotation },
        ...(site.aperture === undefined ? {} : { aperture: site.aperture }),
        ...(site.rides === undefined ? {} : { rides: site.rides }),
      }));
      const placed = clockHold(hold, local);
      if (placed) attachments.push({ id, hold: placed, sites: local });
      continue;
    }
    const place = Rigid.prepareCompose(frame);
    for (const site of affordances) if (allSites || selected.includes(site.id)) {
      const station = {
        id, site: site.id,
        frame: place({ position: site.frame.translation, rotation: site.frame.rotation }),
        ...(site.depth === undefined ? {} : { depth: site.depth }),
        ...(site.aperture === undefined ? {} : { aperture: site.aperture }),
        ...(site.length === undefined ? {} : { length: site.length }),
      };
      if (fixed) stations.push(station);
      if (aimed.includes(site.id)) targets.push({ id, site: site.id, frame: station.frame, fixed,
        ...(site.aperture === undefined ? {} : { aperture: site.aperture }),
        ...(site.rides === undefined ? {} : { rides: site.rides }) });
    }
  }
  return { success: true, value: { measures, stations, ...(sources.animals.length && { withers }),
    ...(attachments.length && { attachments }),
    ...(hinges.length && { hinges }), ...(targets.length && { targets }), ...(bars.length && { bars }),
    ...(balances.length && { balances, forces: sources.forces }) } };
}
