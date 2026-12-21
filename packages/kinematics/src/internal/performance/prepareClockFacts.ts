import {
  AutoMovieGeometryVector3 as V,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { IAutoMovieCompilerFinding, IAutoMovieCompilerRequest, IAutoMovieResult } from "@automovie/interface";

import { hingeArm } from "../human-hand/hingeArm";
import { humanSocket } from "./humanSocket";
import { carrierGeometry } from "./carrierGeometry";
import type { IClockFacts } from "./IClockFacts";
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
    if (height === undefined || !(height > 0 && Number.isFinite(height)))
      return motionFailure("motion.gait", "parameter", model.id, "a positive withers height",
        "A scaled gait requires the animal's measured withers height.");
    withers[key] = height;
  }
  const bars: NonNullable<IClockFacts["bars"]>[number][] = [];
  const balances: NonNullable<IClockFacts["balances"]>[number][] = [];
  for (const { actor, id, scope, bar, response, sockets, tumble } of sources.people) {
    if (!bar && !response && !sockets.length && !tumble) continue;
    const source = { target: "human" as const, id, scope };
    if (response) {
      const profile = request.model.product(source, { type: "humanSegments" });
      if (!profile.success) return profile;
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
    if (!bar && !sockets.length && !tumble) continue;
    const body = request.model.product(source, { type: "humanoid" });
    if (!body.success) return body;
    const sites = [];
    const needed = new Set(sockets);
    if (bar) needed.add("gripLeft").add("gripRight");
    for (const site of needed) {
      const socket = request.model.product(source, { type: "humanoidSite", site });
      if (!socket.success) return socket;
      sites.push({ name: site, ...humanSocket(socket.value) });
    }
    const { skeleton } = body.value;
    if (tumble) {
      const solids = request.model.product(source, { type: "solids" });
      if (!solids.success) return solids;
      const geometry = carrierGeometry(new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])), solids.value);
      if (!geometry) return motionFailure("motion.tumble", "reference", actor,
        "solids bound to the rolling skeleton", "The floor envelope has an unknown carrier.");
      bars.push({ actor, skeleton, sites, geometry });
    } else bars.push({ actor, skeleton, sites });
  }
  const stations: IClockFacts["stations"][number][] = [];
  for (const { actor, id, scope, dimensions } of sources.people) for (const name of dimensions) {
    const value = request.model.product({ target: "human", id, scope }, { type: "bodyMeasure", name });
    if (!value.success) return value;
    measures.push({ actor, name, value: value.value });
  }
  const hinges: NonNullable<IClockFacts["hinges"]>[number][] = [];
  const targets: NonNullable<IClockFacts["targets"]>[number][] = [];
  const attachments: NonNullable<IClockFacts["attachments"]>[number][] = [];
  for (const { id, frame, model, sites: selected, allSites, fixed, targets: aimed, held } of sources.props) {
    if (fixed) stations.push({ id, frame });
    if (!held && aimed.includes(undefined)) targets.push({ id, frame, fixed });
    if (!model || (!selected.length && !allSites)) continue;
    const sites = request.model.product(model, { type: "affordances" });
    if (!sites.success) return sites;
    const loaded = sources.hinges.find((item) => item.id === id);
    if (loaded) {
      const joints = request.model.product(model, { type: "joints" });
      if (!joints.success) return joints;
      for (const site of sites.value) if (loaded.sites.includes(site.id)) {
        const arm = hingeArm(joints.value, site);
        if (arm) hinges.push({ id, site: site.id, radius: arm.radius });
      }
    }
    if (held) {
      const local = sites.value.filter((site) => selected.includes(site.id)).map((site) => ({
        id: site.id, frame: { position: site.frame.translation, rotation: site.frame.rotation },
        ...(site.aperture === undefined ? {} : { aperture: site.aperture }),
      }));
      const grip = local.find((site) => site.id === held.site);
      if (grip) attachments.push({ id, subject: held.subject, side: held.side, grip: grip.frame, sites: local });
      continue;
    }
    const place = Rigid.prepareCompose(frame);
    for (const site of sites.value) if (allSites || selected.includes(site.id)) {
      const station = {
        id, site: site.id,
        frame: place({ position: site.frame.translation, rotation: site.frame.rotation }),
        ...(site.depth === undefined ? {} : { depth: site.depth }),
        ...(site.aperture === undefined ? {} : { aperture: site.aperture }),
        ...(site.length === undefined ? {} : { length: site.length }),
      };
      if (fixed) stations.push(station);
      if (aimed.includes(site.id)) targets.push({ id, site: site.id, frame: station.frame, fixed,
        ...(site.aperture === undefined ? {} : { aperture: site.aperture }) });
    }
  }
  return { success: true, value: { measures, stations, ...(sources.animals.length && { withers }),
    ...(attachments.length && { attachments }),
    ...(hinges.length && { hinges }), ...(targets.length && { targets }), ...(bars.length && { bars }),
    ...(balances.length && { balances, forces: sources.forces }) } };
}
