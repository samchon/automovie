import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryPoseResolutionOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanInput,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieJointAxes,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanBodyAnatomy } from "../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { figurePalms } from "../figure-rig/figurePalms";
import { figureRig } from "../figure-rig/figureRig";
import { figureWarnings } from "../figure-rig/figureWarnings";
import { skinHuman } from "../figure-rig/skinHuman";
import { measureGarmentWearer } from "../garment-wearer/measureGarmentWearer";
import { HUMAN_REFERENCE_SAMPLING } from "./HUMAN_REFERENCE_SAMPLING";
import type { IHumanJawJoint } from "./IHumanJawJoint";
import type { IHumanRings } from "./IHumanRings";
import { STATIONS } from "./STATIONS";
import { TAPES } from "./TAPES";
import { bindDressingFit } from "./bindDressingFit";
import { bounds } from "./bounds";
import { carryHuman } from "./carryHuman";
import { chestSite } from "./chestSite";
import { dressingCuts } from "./dressingCuts";
import { dressingScene } from "./dressingScene";
import { headSite } from "./headSite";
import { humanAnthropometry } from "./humanAnthropometry";
import { humanBodyMeasure } from "./humanBodyMeasure";
import { humanDigitAxes } from "./humanDigitAxes";
import { humanFinding } from "./humanFinding";
import { humanFootSite } from "./humanFootSite";
import { humanHumanoid } from "./humanHumanoid";
import { humanJawJoint } from "./humanJawJoint";
import { humanJointTable } from "./humanJointTable";
import { humanKinematics } from "./humanKinematics";
import { humanLegEfforts } from "./humanLegEfforts";
import { humanMaterialSite } from "./humanMaterialSite";
import { fillHumanMeasureInput } from "./fillHumanMeasureInput";
import { humanMeasureInput } from "./humanMeasureInput";
import { humanMotionMeasure } from "./humanMotionMeasure";
import { humanObservedPaths } from "./humanObservedPaths";
import { humanObservedSkeleton } from "./humanObservedSkeleton";
import { humanPhysicalProfile } from "./humanPhysicalProfile";
import { humanPolygon } from "./humanPolygon";
import { humanPolygonBind } from "./humanPolygonBind";
import { humanPolygonModules } from "./humanPolygonModules";
import { humanPosePaths } from "./humanPosePaths";
import { humanResult } from "./humanResult";
import { humanRigObservations } from "./humanRigObservations";
import { humanRings } from "./humanRings";
import { humanSegmentGeometry } from "./humanSegmentGeometry";
import { humanSegmentLayout } from "./humanSegmentLayout";
import { humanSegmentMasses } from "./humanSegmentMasses";
import { humanSegmentProperties } from "./humanSegmentProperties";
import { humanSegments } from "./humanSegments";
import { humanStandingPositions } from "./humanStandingPositions";
import { humanTailorMeasurements } from "./humanTailorMeasurements";
import { installHumanParameters } from "./installHumanParameters";
import { installModelSkin } from "./installModelSkin";
import { materialSiteInput } from "./materialSiteInput";
import { materialSiteMesh } from "./materialSiteMesh";
import { placeDressingLayers } from "./placeDressingLayers";
import { prepareHumanSurface } from "./prepareHumanSurface";
import { prepareModelSkin } from "./prepareModelSkin";
import { readHumanScope } from "./readHumanScope";
import { suppliedSection } from "./suppliedSection";
import { suppliedWearer } from "./suppliedWearer";
import { thighSite } from "./thighSite";
import { withHumanWarnings } from "./withHumanWarnings";

/** Register independent, content-keyed reads. Only the enclosing request sees the source. */
export function installHumanModel(
  registry: IAutoMovieCompilerRegistry,
  solver?: IAutoMovieGarmentSolver,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModelProvider.IView {
  const cut: ReturnType<typeof AutoMovieGeometryGarment.install> = AutoMovieGeometryGarment.install(
    registry,
  );
  const registered: ReturnType<typeof installModelSkin> = installModelSkin(
    registry,
  );
  const body: IQuery<IBody, "anthropometry"> = registry.register<IBody, IAutoMovieModelProducts.IAnthropometry, IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.anthropometry",
      keying: "content",
      execute: (
        _context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<IBody>,
      ): IProjection<"anthropometry"> =>
        humanResult(
          "human.anthropometry",
          humanAnthropometry(key.input.anatomy, key.input.prior),
        ),
    },
  );
  const calibration = installHumanParameters(registry, body);
  const skeleton: IQuery<readonly IAutoMovieHumanInput.IObservation[], "skeleton"> = registry.register<readonly IAutoMovieHumanInput.IObservation[], IAutoMovieHumanSharedSkeleton, IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.skeleton",
      keying: "content",
      execute: (
        _context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<readonly IAutoMovieHumanInput.IObservation[]>,
      ): IProjection<"skeleton"> =>
        humanResult("human.skeleton", humanObservedSkeleton(key.input)),
    },
  );
  const paths: IQuery<ReturnType<typeof humanPosePaths>, "skeleton"> = registry.register<
    ReturnType<typeof humanPosePaths>, IAutoMovieHumanSharedSkeleton, IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.posePaths",
    keying: "content",
    execute: (
      _context: IAutoMovieCompilerQueryContext,
      key: IAutoMovieCompilerContentKey<ReturnType<typeof humanPosePaths>>,
    ): IProjection<"skeleton"> =>
      humanResult(
        "human.posePaths",
        humanObservedPaths(key.input.observations, key.input.joints),
      ),
  });
  const rings = registry.register<
    Parameters<typeof humanRings>[0], IHumanRings, IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.rings",
    keying: "content",
    execute: (
      _context: IAutoMovieCompilerQueryContext,
      key: IAutoMovieCompilerContentKey<Parameters<typeof humanRings>[0]>,
    ): ReturnType<typeof humanRings> =>
      humanRings(key.input),
  });
  type Surface = ReturnType<typeof materialSiteInput>;
  const footSite = registry.register<
    Parameters<typeof humanFootSite>[0], IAutoMovieModelProducts.IHumanoidSite, IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.footSite",
    keying: "content",
    execute: (_context, key) => humanFootSite(key.input),
  });
  const siteMesh = registry.register<
    Surface, Extract<ReturnType<typeof materialSiteMesh>, { success: true }>["value"], IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.materialSiteMesh",
    keying: "content",
    execute: (_context, key) => materialSiteMesh(key.input),
  });
  const material = registry.register<
    { site: IAutoMovieCompilerModel.IHumanoidSite["site"]; surface: Surface },
    IAutoMovieModelProducts.IHumanoidSite, IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.humanoidSite",
    keying: "content",
    execute: (context, key) =>
      humanMaterialSite(
        key.input.site,
        siteMesh(context, { type: "content", input: key.input.surface }),
      ),
  });
  const bind: IQuery<IPolygon, "polygonBind"> = registry.register<
    IPolygon, IAutoMovieModelProducts["polygonBind"], IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.polygonBind",
    keying: "content",
    execute: (_context, key) =>
      humanPolygonBind(key.input.rig, key.input.observations),
  });
  const polygon: IQuery<IPolygon, "polygon"> = registry.register<IPolygon, IAutoMovieModelProducts["polygon"], IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.polygon",
      keying: "content",
      execute: (
        context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<IPolygon>,
      ): IProjection<"polygon"> => {
        const bones = bind(context, key);
        if (!bones.success) return bones;
        return humanPolygon(
          rings(context, { type: "content", input: bones.value }),
        );
      },
    },
  );
  const humanoid: IQuery<IAutoMovieHumanSharedSkeleton, "humanoid"> = registry.register<
    IAutoMovieHumanSharedSkeleton, IAutoMovieModelProducts.IHumanoid, IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.humanoid",
    keying: "content",
    execute: (_context, key) => ({
      success: true,
      value: humanHumanoid(key.input, "human"),
    }),
  });
  const solids = registry.register<
    ISolids, Parameters<typeof humanSegmentProperties>[0], IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.segmentGeometry",
    keying: "content",
    execute: (context, key) => {
      const surface = rings(context, {
        type: "content",
        input: key.input.bones,
      });
      if (!surface.success) return surface;
      return humanSegmentGeometry({
        ...key.input,
        modules: surface.value.modules,
      });
    },
  });
  const properties = registry.register<
    ISolids, Parameters<typeof humanSegments>[0], IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.segmentProperties",
    keying: "content",
    execute: (context, key) => {
      const geometry = solids(context, key);
      return geometry.success
        ? humanSegmentProperties(geometry.value)
        : geometry;
    },
  });
  const segments = registry.register<
    ISegments, IAutoMovieModelProducts.IHumanSegments, IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.humanSegments",
    keying: "content",
    execute: (context, key) => {
      const { rig, bones, observations, massKg, prior, stature } = key.input;
      const person = humanoid(context, { type: "content", input: rig });
      if (!person.success) return person;
      const layout = humanSegmentLayout(person.value);
      const measured = humanSegmentMasses(
        layout.map(({ bone }) => bone),
        observations ?? [],
        massKg,
        prior,
        stature === undefined ? undefined : stature / 1000,
      );
      if (!measured.success) return measured;
      const geometry = properties(context, {
        type: "content",
        input: { layout, joints: person.value.joints, bones },
      });
      if (!geometry.success)
        return withHumanWarnings(measured.warnings, geometry);
      return withHumanWarnings(
        measured.warnings,
        humanSegments(geometry.value, measured.value),
      );
    },
  });
  const jaw = registry.register<
    Parameters<typeof humanJawJoint>[0], IHumanJawJoint, IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.jaw",
    keying: "content",
    execute: (_context, key) => humanJawJoint(key.input, "human.rig"),
  });
  const figure: IQuery<IFigure, "rig"> = registry.register<
    IFigure, IAutoMovieModelProducts["rig"], IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.rig", keying: "content",
    execute: (context, key) => {
      const { rig, bones, weights, sex, stature, jaw: hinge } = key.input;
      const person = humanoid(context, { type: "content", input: rig });
      if (!person.success) return person;
      const { joints } = person.value;
      const geometry = solids(context, { type: "content", input: { layout: humanSegmentLayout(person.value), joints, bones } });
      if (!geometry.success) return geometry;
      const masses = segments(context, { type: "content", input: { rig, bones, stature, ...weights } });
      // Without a weight the masses are unknown, and the figure moves without them.
      const unweighed = [
        ...(masses.warnings ?? []),
        ...(masses.success ? [] : masses.errors.map((error) => ({ ...error, severity: "warning" as const }))),
      ];
      const palms = figurePalms(person.value.skeleton, geometry.value);
      try {
        const made = figureRig("human", {
          joints, solids: geometry.value, palms: palms.regions, jaw: hinge, segments: masses.value?.segments ?? null,
          axes: new Map(person.value.skeleton.bones.flatMap((
            { bone, axes },
          ): [string, IAutoMovieJointAxes][] =>
            axes ? [[bone, axes]] : [])),
          follows: AutoMovieGeometryPoseResolutionOperations.settleJointFollows(person.value.skeleton),
          person: masses.success && sex && stature ? { male: sex === "male", height: stature / 1000, mass: masses.value.mass } : null,
        });
        return { success: true, value: made, warnings: [...unweighed, ...palms.warnings, ...figureWarnings(made)] };
      } catch (error) {
        return {
          success: false, value: null,
          errors: [humanFinding("human.rig", "unsupported", [], "a figure whose parts, tips and faces are measured",
            error instanceof Error ? error.message : "Invalid figure.")],
        };
      }
    },
  });
  const profile: IQuery<IDriven, "profile"> = registry.register<
    IDriven, IAutoMovieModelProducts["profile"], IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.profile",
    keying: "content",
    execute: (context, key) => {
      const { sex, ...weights } = key.input;
      const { rig, bones, stature } = weights;
      const person = humanoid(context, { type: "content", input: rig });
      if (!person.success) return person;
      const weighed = segments(context, { type: "content", input: weights });
      if (!weighed.success) return weighed;
      return withHumanWarnings(
        weighed.warnings,
        humanPhysicalProfile({
          joints: person.value.joints,
          bones,
          segments: weighed.value,
          sex,
          stature: stature === undefined ? undefined : stature / 1000,
        }),
      );
    },
  });
  const modules: IQuery<IModules, "polygonModules"> = registry.register<
    IModules, IAutoMovieModelProducts["polygonModules"], IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.polygonModules",
    keying: "content",
    execute: (context, key) => {
      const { drawing, pose } = key.input;
      const rig = humanoid(context, { type: "content", input: drawing.rig });
      if (!rig.success) return rig;
      const mesh = polygon(context, { type: "content", input: drawing });
      if (!mesh.success) return mesh;
      return humanPolygonModules(rig.value, mesh.value, pose);
    },
  });
  type IControls = Parameters<typeof humanJointTable>[0];
  const table: IQuery<IControls, "jointTable"> = registry.register<IControls, IAutoMovieHumanJointTable, IAutoMovieModelReader.Finding, "content">({
    name: "human.jointTable", keying: "content",
    execute: (
      _context: IAutoMovieCompilerQueryContext,
      key: IAutoMovieCompilerContentKey<IControls>,
    ): IProjection<"jointTable"> =>
      ({ success: true, value: humanJointTable(key.input) }),
  });
  // Clinical axes follow the ordered controls, and those of a digit the way its
  // bone points. Changing the length of another segment moves its pivot but keeps
  // the controls and their ranges.
  function controls(
    context: IAutoMovieCompilerQueryContext,
    rig: IAutoMovieHumanSharedSkeleton,
  ): IProjection<"jointTable"> {
    const digits = humanDigitAxes(rig.bones);
    return table(context, {
      type: "content",
      input: {
        bones: rig.bones.map(({ bone }) => {
          const axes = digits.get(bone);
          return axes ? { bone, axes } : { bone };
        }),
      },
    });
  }
  type IMeasureInput = ReturnType<typeof humanMeasureInput>;
  const dimension: IQuery<IMeasureInput, "bodyMeasure"> = registry.register<
    IMeasureInput, number, IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.bodyMeasure",
    keying: "content",
    execute: (_context, key) =>
      humanResult("human.bodyMeasure", humanBodyMeasure(key.input)),
  });
  const measure: IQuery<IMeasure, "measure"> = registry.register<IMeasure, IAutoMovieModelProducts["measure"], IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.measure",
      keying: "content",
      execute: (
        _context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<IMeasure>,
      ): IProjection<"measure"> => {
        const input: IMeasure = key.input;
        return humanResult(
          "human.measure",
          humanMotionMeasure(
            input.skeleton,
            input.anatomy,
            input.prior,
            input.extremities,
            input.headCircumference,
            input.massKg,
            input.generated,
          ),
        );
      },
    },
  );
  const efforts: IQuery<IEfforts, "jointTable"> = registry.register<IEfforts, IAutoMovieHumanJointTable, IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.legEfforts",
      keying: "content",
      execute: (
        _context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<IEfforts>,
      ): IProjection<"jointTable"> => {
        const { joints, sex, stature, prior, massKg }: IEfforts = key.input;
        return {
          success: true,
          value: humanLegEfforts(joints, sex, stature, prior, massKg),
        };
      },
    },
  );
  const wearer: IQuery<ISurface, "wearer"> = registry.register<ISurface, IAutoMovieModelProducts["wearer"], IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.wearer",
      keying: "content",
      execute: (
        _context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<ISurface>,
      ): IProjection<"wearer"> =>
        suppliedWearer(key.input),
    },
  );
  const garmentMeasurements: IQuery<IAutoMovieModelProducts["wearer"], "garmentMeasurements"> = registry.register<
    IAutoMovieModelProducts["wearer"], IAutoMovieModelProducts["garmentMeasurements"], IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.garmentMeasurements", keying: "content",
    execute: (
      _context: IAutoMovieCompilerQueryContext,
      key: IAutoMovieCompilerContentKey<IAutoMovieModelProducts["wearer"]>,
    ): IProjection<"garmentMeasurements"> => {
      const measured = measureGarmentWearer(key.input);
      if (measured.success) return { success: true, value: measured.value };
      return {
        success: false, value: null,
        errors: measured.errors.map((error) => ({
          ...humanFinding("human.garmentMeasurements", "unsupported", ["wearer", ...error.path.split(".")],
            error.expected, error.reason),
          fix: error.fix,
        })),
      };
    },
  });
  const section: IQuery<ISection, "section"> = registry.register<ISection, IAutoMovieModelProducts["section"], IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.section",
      keying: "content",
      execute: (
        _context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<ISection>,
      ): IProjection<"section"> => {
        const input: ISection = key.input;
        return suppliedSection(
          input.wearer,
          input.vertices,
          input.name,
          input.center,
        );
      },
    },
  );
  const placement: IQuery<IPlacement, "layers"> = registry.register<IPlacement, IAutoMovieModelProducts["layers"], IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.layers",
      keying: "content",
      execute: (
        _context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<IPlacement>,
      ): IProjection<"layers"> => {
        const { neutral, supports, cuts, centers, vertices, stance }: IPlacement = key.input;
        return placeDressingLayers(
          neutral,
          supports,
          cuts,
          centers,
          vertices,
          solver,
          stance,
        );
      },
    },
  );
  const pose: IQuery<IPose, "kinematics"> = registry.register<IPose, IAutoMovieModelProducts["kinematics"], IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.kinematics",
      keying: "content",
      execute: (
        _context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<IPose>,
      ): IProjection<"kinematics"> => {
        const { rig, joints, demand }: IPose = key.input;
        return humanResult(
          "human.kinematics",
          humanKinematics(rig, joints, demand),
        );
      },
    },
  );
  return (
    request: IAutoMovieCompilerRequest,
  ): IAutoMovieCompilerModelProvider.IView => {
    function product<const Request extends IAutoMovieCompilerModel.IProduct>(
      ...args: Request
    ): IAutoMovieResult<IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null> {
      const [source, demand]: IAutoMovieCompilerModel.IProduct = args;
      return request.run<IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieModelReader.Finding>(
        site(source),
        (
          context: IAutoMovieCompilerQueryContext,
        ): IProjection<Request[1]["type"]> => {
          function dressing(): IAutoMovieCompilerQueryContext.IMember<IAutoMovieDressing> | undefined {
            if (typeof source === "string")
              return context.member("dressing", source);
            if ("target" in source && source.target === "dressing")
              return context.member("dressing", source.id, source.scope);
            if ("type" in source && source.type === "dressing")
              return context.member("dressing", source.id);
            return undefined;
          }
          function surface(): ISurface | undefined {
            const input: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["wearer"]> | undefined =
              dressing()?.field("wearer")?.value;
            return input?.type === "surface" ? input : undefined;
          }
          let vertices: readonly number[] | undefined;
          let neutralWearer: IProjection<"wearer"> | undefined;
          function resolveWearer(): IProjection<"wearer"> {
            const member = dressing();
            const stance = member?.field("stance")?.value;
            const input = surface();
            if (input) {
              if (stance?.length)
                return unavailable("wearer", "a registered Human for an articulated stance");
              vertices = input.vertices;
              return wearer(context, { type: "content", input });
            }
            const prepared = prepareWearer();
            if (!prepared.success) return prepared;
            const binding = hear(registered.wearer(context, prepared.value, stance));
            if (!binding.success) return binding;
            vertices = binding.value.vertices;
            return { success: true, value: binding.value.neutral };
          }
          /** The skin that a dressing without a surface of its own lies on. */
          function prepareWearer(): IProjection<"skinPreparation"> {
            const member = dressing();
            const target = member?.field("wearer")?.value;
            if (!member || !target)
              return unavailable("wearer", "a registered dressing");
            if (target.type === "surface")
              return unavailable("wearerSkin", "a registered Human or skin");
            const local = [
              ...(typeof source !== "string" && "target" in source ? (source.scope ?? []) : []),
              { type: "dressing" as const, id: member.id },
            ];
            const scope = target.type === "reference" ? target.scope : local;
            const type = target.type === "reference" ? target.target : target.type;
            if (type === "human") {
              const human = readHumanScope(local, scope, (owners) => context.member("human", target.id, owners));
              if (!human) return unavailable("wearer", "a registered Human");
              return hear(prepareHumanSurface(context, human, {
                piecesChord: HUMAN_REFERENCE_SAMPLING.piecesChord,
                detail: "coordinates",
              }, calibration, skeleton));
            }
            if (type !== "skin")
              return unavailable("wearer", "an indexed neutral surface");
            const owners = readHumanScope(local, scope, (path) =>
              context.member("skin", target.id, path) ? path : undefined);
            if (!owners) return unavailable("wearer", "a registered skin");
            return hear(prepareModelSkin(context, { target: "skin", id: target.id, scope: owners }, calibration, skeleton));
          }
          function readSection(
            name: string, target?: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["wearer"]>,
          ): IProjection<"section"> {
            const input: ISurface | undefined = target === undefined ? surface() : target.type === "surface" ? target : undefined;
            if (!input) return unavailable("section", "a neutral surface");
            const center: IAutoMovieVector3 | undefined = input.sections && Object.hasOwn(input.sections, name)
              ? input.sections[name] : undefined;
            if (!center)
              return unavailable("section", `a measured centre for ${name}`);
            const neutral: IProjection<"wearer"> = wearer(context, { type: "content", input });
            if (!neutral.success) return neutral;
            return section(context, { type: "content", input: {
              wearer: neutral.value, vertices: input.vertices, name, center,
            } });
          }
          type Member = IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>;
          let rest: ReturnType<typeof calibration.stations> | undefined;
          function stations(
            member: Member,
          ): ReturnType<typeof calibration.stations> {
            rest ??= calibration.stations(context, member, "T");
            return rest;
          }
          function withSections(
            member: Member,
            rows: readonly IAutoMovieHumanInput.IObservation[],
          ): readonly IAutoMovieHumanInput.IObservation[] {
            const sections = member.child("bones")?.child("sections");
            if (!sections) return rows;
            return rows.map((row) => {
              const calipers = sections.child(row.joint)?.value;
              if (!calipers) return row;
              const foot = calipers.foot;
              if (!foot) return { ...calipers, ...row };
              return { ...calipers, ...row, foot: {
                ...foot, heel: V.add(row.center, foot.heel),
                heelMiddle: V.add(row.center, foot.heelMiddle),
                ballMiddle: V.add(row.center, foot.ballMiddle),
              } };
            });
          }
          // What the preparations of this read tell of the person, whichever product carries it out.
          const told: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
          function hear<Result extends { readonly warnings?: readonly (typeof told)[number][] }>(
            result: Result,
          ): Result {
            told.push(...result.warnings ?? []);
            return result;
          }
          let cached: ReturnType<typeof calibration.generate> | undefined;
          function generated(
            member: Member,
          ): ReturnType<typeof calibration.generate> {
            if (cached) return cached;
            // The parts were weighed on a subject whose joints nobody measured.
            if (member.child("segmentMasses")?.child(0))
              told.push({
                ...humanFinding("human.skeleton", "unsupported", ["observations"],
                  "T landmarks for the measured carriers",
                  "The masses of the parts come without the joints of their subject. They are laid on the predicted body."),
                severity: "warning",
              });
            const admitted = hear(calibration.admit(context, member));
            if (!admitted.success) return admitted;
            cached = calibration.generate(context, admitted.value);
            return cached;
          }
          function resolveSkeleton(member: Member): IProjection<"skeleton"> {
            if (member.child("bones") || member.child("observations")?.child(0)) {
              const result = stations(member);
              if (!result.success) return result;
              return skeleton(context, { type: "content", input: humanRigObservations(result.value, "T") });
            }
            const result = generated(member);
            return result.success ? { success: true, value: result.value.skeleton } : result;
          }
          function drawing(
            member: Member,
            rig: IAutoMovieHumanSharedSkeleton,
          ): IPolygon {
            // A successful generated skeleton and its sections share a single calibration.
            const observations = rest?.success ? withSections(member, rest.value)
              : cached?.success ? cached.value.observations : [];
            return { rig, observations };
          }
          const results: IProjections = {
            tailorMeasurements: () => {
              const member = find(context, source);
              if (!member)
                return unavailable("tailorMeasurements", "a registered Human");
              const anatomy = results.anthropometry!();
              if (!anatomy.success) return anatomy;
              const feet = member.child("parameters")?.child("extremities")?.child("feet");
              const left: number | undefined = feet?.child("left")?.child("ankleHeight")?.value;
              const right: number | undefined = feet?.child("right")?.child("ankleHeight")?.value;
              const direct = left === undefined || right === undefined ? undefined : humanTailorMeasurements(anatomy.value, left, right);
              if (direct?.success) return direct;
              // Omitted tapes and ankles resolve through the same body-anatomy law as
              // the skeleton. A tape that the survey prior should have given is named.
              const admitted = calibration.admit(context, member);
              if (!admitted.success) return direct ?? admitted;
              const ankles = admitted.value.extremities!.feet!;
              return withHumanWarnings(
                member.child("prior") ? direct?.errors.map((error) => ({ ...error, severity: "warning" as const })) : undefined,
                humanTailorMeasurements(anatomy.value, ankles.left.ankleHeight, ankles.right.ankleHeight,
                  AutoMovieHumanBodyAnatomy.resolve(admitted.value)));
            },
            bodySections: () => {
              const member = find(context, source);
              if (!member)
                return unavailable("bodySections", "a registered Human");
              // The same demand as a dressed Human's, so both read one surface.
              const prepared = hear(prepareHumanSurface(context, member, {
                piecesChord: HUMAN_REFERENCE_SAMPLING.piecesChord,
                detail: "coordinates",
              }, calibration, skeleton));
              return prepared.success ? registered.sections(context, prepared.value) : prepared;
            },
            skinPreparation: (): IProjection<"skinPreparation"> =>
              prepareModelSkin(context, source, calibration, skeleton),
            appearance: (): IProjection<"appearance"> => {
              if (demand.type !== "appearance")
                return unavailable("appearance", "a skin appearance request");
              const author: Parameters<typeof registered.appearance>[2] = {};
              const prepared = prepareModelSkin(context, source, calibration, skeleton, (
                parameters,
              ) => {
                const pigment = parameters.child("pigmentation")?.value;
                if (pigment) author.pigmentation = pigment;
                const surface = parameters.child("appearance");
                if (surface) author.appearance = {
                  skin: surface.child("skin")!.value,
                  hair: surface.child("hair")!.value,
                  browPair: surface.child("browPair")!.value,
                  lashPair: surface.child("lashPair")!.value,
                };
              });
              if (!prepared.success) return prepared;
              return withHumanWarnings(prepared.warnings, registered.appearance(context, prepared.value, author, demand.size));
            },
            skin: (): IProjection<"skin"> => {
              const prepared: IProjection<"skinPreparation"> = results.skinPreparation!();
              if (!prepared.success) return prepared;
              return withHumanWarnings(prepared.warnings, registered.skin(context, prepared.value));
            },
            wearer: (): IProjection<"wearer"> => {
              neutralWearer ??= resolveWearer();
              return neutralWearer;
            },
            wearerSkin: (): IProjection<"wearerSkin"> => {
              const prepared = prepareWearer();
              return prepared.success ? withHumanWarnings(prepared.warnings, registered.wearerSkin(context, prepared.value)) : prepared;
            },
            garmentMeasurements: (): IProjection<"garmentMeasurements"> => {
              const neutral: IProjection<"wearer"> = results.wearer!();
              if (!neutral.success) return neutral;
              return garmentMeasurements(context, { type: "content", input: neutral.value });
            },
            section: (): IProjection<"section"> => demand.type === "section"
              ? readSection(demand.name) : unavailable("section", "a section name"),
            layers: (): IProjection<"layers"> => {
              const member: ReturnType<typeof dressing> = dressing();
              const layers: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]> | undefined =
                member?.field("layers")?.value;
              if (!member || !layers)
                return unavailable("layers", "a registered dressing");
              if (!layers.length) return { success: true, value: [] };
              const cuts: ReturnType<typeof dressingCuts> = dressingCuts(context, [
                ...(typeof source !== "string" && "target" in source ? (source.scope ?? []) : []),
                { type: "dressing", id: member.id },
              ], layers, cut, readSection);
              const neutral: IProjection<"wearer"> = results.wearer!();
              if (!cuts.success || !neutral.success) return {
                success: false, value: null,
                errors: [...(cuts.success ? [] : cuts.errors), ...(neutral.success ? [] : neutral.errors)],
              };
              const centers: Record<string, IAutoMovieVector3> = {};
              const sections: ISurface["sections"] = surface()?.sections;
              for (const { at } of layers)
                if (
                  "type" in at && at.type === "section" && sections && Object.hasOwn(sections, at.name)
                )
                  Object.defineProperty(centers, at.name, { value: sections[at.name], enumerable: true });
              return placement(context, { type: "content", input: {
                neutral: neutral.value, cuts: cuts.value, centers, vertices, stance: member.field("stance")?.value ?? [],
                supports: layers.map((
                  layer: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>,
                ): IPlacement["supports"][number] =>
                  ({ id: layer.id, at: layer.at, clearance: layer.clearance, fabric: layer.fabric, stretch: layer.stretch,
                    ...(layer.fastened && { fastened: layer.fastened }) })),
              } });
            },
            fit: (): IProjection<"fit"> => {
              const placed: IProjection<"layers"> = results.layers!();
              if (!placed.success) return placed;
              const neutral: IProjection<"wearer"> = results.wearer!();
              if (!neutral.success) return neutral;
              const member: ReturnType<typeof dressing> = dressing()!;
              return bindDressingFit(neutral.value, member.field("layers")!.value, placed.value,
                member.field("coverage")?.value, vertices, undefined, solver);
            },
            scene: (): IProjection<"scene"> => {
              if (typeof source !== "string" && (
                ("type" in source && source.type === "skin") || ("target" in source && source.target === "skin")
              )) {
                const skin: IProjection<"skin"> = results.skin!();
                return skin.success ? { ...skin, value: skin.value.model } : skin;
              }
              if (typeof source === "string" || ("type" in source && source.type === "human") ||
                  ("target" in source && source.target === "human"))
                return results.polygon!();
              const member: ReturnType<typeof dressing> = dressing();
              if (!member)
                return unavailable("scene", "a registered dressing or a bound Human drawing");
              const dressed: IProjection<"dressed"> = results.dressed!();
              if (!dressed.success) return dressed;
              return { success: true, value: dressingScene(member.id, member.field("layers")!.value, dressed.value) };
            },
            humanoid: (): IProjection<"humanoid"> => {
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              const result = humanoid(context, { type: "content", input: rig.value });
              if (!result.success) return result;
              const id = find(context, source)!.id;
              return { success: true, value: { ...result.value, skeleton: { ...result.value.skeleton, id } } };
            },
            humanoidSite: (): IProjection<"humanoidSite"> => {
              if (demand.type !== "humanoidSite" ||
                  !chestSite(demand.site) && !headSite(demand.site) && demand.site !== "seat" &&
                  !thighSite(demand.site) && demand.site !== "abdomen" && demand.site !== "lowerBack" &&
                  demand.site !== "nape" && demand.site !== "throat" && demand.site !== "back" &&
                  demand.site !== "liver" && demand.site !== "spleen" && demand.site !== "groin" &&
                  !/^(kidney|ribs|neck|knee|shin|calf|upperArm|elbow|forearm|wrist|instep|footTop|heel|ball|toe|sole|palm|palmBearing|grip|fist|handBack|(thumb|index|middle|ring|little)(Pad|Tip))(Right|Left)$/.test(demand.site))
                return unavailable("humanoidSite", "an oriented head, trunk, seat, thigh, knee, forearm, foot, hand or digit surface");
              const member = find(context, source);
              if (!member)
                return unavailable("humanoidSite", "a registered Human");
              const foot = /^(heel|ball|toe|sole|instep|footTop)/.test(demand.site);
              const side = demand.site.endsWith("Left") ? "left" : "right";
              const surface: Surface | null = foot ? null : materialSiteInput(demand.site, []);
              const names: readonly string[] = surface?.names ??
                [side + "Foot", side + "HalluxDistal", ...(/^(instep|footTop)/.test(demand.site)
                  ? ["Subtalar", "Midfoot", "HalluxProximal", "Toe2Proximal", "Toe3Proximal", "Toe4Proximal", "Toe5Proximal"]
                    .map((name) => side + name)
                  : demand.site.startsWith("toe") ? [side + "HalluxProximal"] : [])];
              const rows = member.child("observations");
              const observations: IAutoMovieHumanInput.IObservation[] = [];
              if (member.child("bones")) {
                const result = stations(member);
                if (!result.success) return result;
                observations.push(...withSections(member, result.value.filter((
                  item,
                ) => names.includes(item.joint))));
              } else if (rows?.child(0)) {
                for (let i = 0;; ++i) {
                  const row = rows.child(i);
                  if (!row) break;
                  if (
                    names.includes(row.child("joint")!.value) && row.child("posture")!.value === "T"
                  )
                    observations.push(row.value);
                }
              } else {
                const result = generated(member);
                if (!result.success) return result;
                for (const item of result.value.observations)
                  if (names.includes(item.joint)) observations.push(item);
              }
              if (!surface)
                return footSite(context, { type: "content", input: { site: demand.site, observations } });
              return material(context, { type: "content", input: {
                site: demand.site, surface: { ...surface, observations },
              } });
            },
            polygonBind: (): IProjection<"polygonBind"> => {
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              return bind(context, { type: "content", input: drawing(find(context, source)!, rig.value) });
            },
            polygonModules: (): IProjection<"polygonModules"> => {
              if (demand.type !== "polygonModules")
                return unavailable("polygonModules", "a module request");
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              const member = find(context, source)!;
              if (demand.pose && demand.pose.skeleton !== member.id)
                return unavailable("polygonModules", "a pose targeting " + member.id);
              return modules(context, { type: "content", input: {
                drawing: drawing(member, rig.value),
                ...(demand.pose ? { pose: { ...demand.pose, skeleton: "human" } } : {}),
              } });
            },
            polygon: (): IProjection<"polygon"> => {
              const rig: IProjection<"skeleton"> = results.skeleton!();
              if (!rig.success) return rig;
              const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> = find(context, source)!;
              const draw = polygon(context, { type: "content", input: drawing(member, rig.value) });
              return draw.success ? { success: true, value: { ...draw.value, id: member.id, name: member.id } } : draw;
            },
            dressed: (): IProjection<"dressed"> => {
              const placed: IProjection<"layers"> = results.layers!();
              if (!placed.success) return placed;
              const neutral: IProjection<"wearer"> = results.wearer!();
              if (!neutral.success) return neutral;
              if (demand.type === "dressed" && Object.keys(demand.pose).length)
                return unavailable("dressed", "a posed surface binding");
              const { positions, indices, physicalVertices }: IAutoMovieModelProducts["wearer"] = neutral.value;
              const member: ReturnType<typeof dressing> = dressing()!;
              const coverage: IAutoMovieDressing["coverage"] = member.field("coverage")?.value;
              let report: IAutoMovieGarmentStretchFit.IReport | null = null;
              const contributors: Map<number, Set<string>> = new Map();
              let layers: IAutoMovieModelProducts["layers"] = placed.value;
              if (coverage) {
                const binding: IProjection<"fit"> = bindDressingFit(neutral.value, member.field("layers")!.value,
                  placed.value, coverage, vertices, (
                    triangle: number,
                    layer: string,
                  ): void => {
                    const names: Set<string> = contributors.get(triangle) ?? new Set<string>();
                    names.add(layer);
                    contributors.set(triangle, names);
                  }, solver);
                if (!binding.success) return binding;
                const buffers: Float32Array[] = binding.value.layers.map(
                  (layer: IAutoMovieGarmentStretchFit.ILayer): Float32Array => new Float32Array(layer.positions.length),
                );
                report = binding.value.update(positions, buffers);
                if (!report.success) return {
                  success: false, value: null,
                  errors: [humanFinding("human.dressed", "uncertain", ["coverage"], "fully covered skin regions",
                    [...report.findings ?? [], ...report.regions.filter((
                      region: IAutoMovieGarmentStretchFit.IRegion,
                    ): boolean => !region.success)
                      .map((
                        region: IAutoMovieGarmentStretchFit.IRegion,
                      ): string =>
                        region.reason ?? `${region.name}: uncovered ${region.uncovered}, unresolved ${region.unresolved} square metres.`)]
                      .join(" ") || "The draw buffers do not preserve the admitted fit.")],
                };
                layers = placed.value.map((
                  layer: IAutoMovieModelProducts.ILayer,
                  i: number,
                ): IAutoMovieModelProducts.ILayer => ({
                  ...layer, surface: {
                    ...layer.surface, bounds: bounds(buffers[i]!),
                    mesh: { ...layer.surface.mesh, positions: Array.from(buffers[i]!), normals: null },
                  },
                }));
              }
              return { success: true, value: {
                body: [{
                  positions: Array.from(positions), indices: Array.from(indices), normals: null, uvs: null, skin: null,
                  ...(physicalVertices ? { physicalVertices } : {}),
                }],
                layers, report, coverage: Array.from(contributors, (
                  [triangle, names],
                ): IAutoMovieModelProducts.ICoverage =>
                  ({ mesh: "body.0", triangle, layers: [...names] })),
              } };
            },
            anthropometry: (): IProjection<"anthropometry"> => {
              const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined = find(context, source);
              if (!member)
                return unavailable("anthropometry", "a registered Human");
              if (!member.child("parameters"))
                return unavailable("anthropometry", "body measurements");
              return hear(body(context, { type: "content", input: {
                anatomy: member.child("parameters")!.child("body")!.child("anatomy")!.value,
                prior: member.field("prior")?.value,
              } }));
            },
            skeleton: (): IProjection<"skeleton"> => {
              const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined = find(context, source);
              return member ? resolveSkeleton(member) : unavailable("skeleton", "a registered Human");
            },
            bodyMeasure: (): IProjection<"bodyMeasure"> => {
              const member = find(context, source);
              if (!member || demand.type !== "bodyMeasure")
                return unavailable("bodyMeasure", "a registered Human and dimension");
              if (member.child("bones") && Object.hasOwn(STATIONS, demand.name)) {
                const rig = results.skeleton!();
                if (!rig.success) return rig;
                return humanResult("human.bodyMeasure", humanBodyMeasure({
                  type: "standing", name: demand.name as keyof typeof STATIONS, positions: humanStandingPositions(rig.value),
                }));
              }
              if (!member.child("parameters") && demand.name !== "mass")
                return unavailable("bodyMeasure", "body measurements");
              const input = humanMeasureInput(member, demand.name);
              if ((input.type === "headRadius" && input.circumference === undefined) ||
                  (input.type === "pair" && (input.left === undefined || input.right === undefined))) {
                const admitted = calibration.admit(context, member);
                return admitted.success
                  ? dimension(context, { type: "content", input: fillHumanMeasureInput(input, admitted.value) })
                  : admitted;
              }
              // Keep direct reads narrow. Only generate an unobserved subject
              // for joint positions or missing tapes without a declared prior.
              // A tape without a survey model omits the prior from its
              // numerical key. Its absence there does not authorize replacing
              // a measured subject with a generated body.
              if ((input.type === "joint" || (input.type === "tape" && input.name !== "stature" &&
                  input.anatomy[TAPES[input.name]] === undefined && !member.child("prior"))) &&
                  !member.child("bones") && !member.child("observations")?.child(0)) {
                const result = generated(member);
                if (!result.success) return result;
                if (input.type === "joint")
                  return humanResult("human.bodyMeasure", humanBodyMeasure({
                    type: "standing", name: input.name, positions: humanStandingPositions(result.value.skeleton),
                  }));
                const key = TAPES[input.name];
                return dimension(context, { type: "content", input: {
                  ...input, anatomy: { [key]: result.value.measures[key] },
                } });
              }
              return dimension(context, { type: "content", input });
            },
            measure: (): IProjection<"measure"> => {
              const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined = find(context, source);
              if (!member) return unavailable("measure", "a registered Human");
              const anatomy: IProjection<"anthropometry"> = results.anthropometry!();
              const rig: IProjection<"skeleton"> = results.skeleton!();
              if (!anatomy.success || !rig.success) return {
                success: false, value: null,
                errors: [...(anatomy.success ? [] : anatomy.errors), ...(rig.success ? [] : rig.errors)],
              };
              const admitted = calibration.admit(context, member);
              if (!admitted.success) return admitted;
              return measure(context, { type: "content", input: {
                skeleton: rig.value, anatomy: anatomy.value, prior: member.field("prior")?.value,
                ...(cached?.success ? { generated: cached.value.measures } : {}),
                massKg: member.field("massKg")?.value,
                extremities: admitted.value.extremities,
                headCircumference: admitted.value.head.circumference,
              } });
            },
            jointTable: (): IProjection<"jointTable"> => {
              const rig: IProjection<"skeleton"> = results.skeleton!();
              if (!rig.success) return rig;
              const joints = controls(context, rig.value);
              if (!joints.success || demand.type === "control") return joints;
              const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> = find(context, source)!;
              const prior: IAutoMovieHumanSurveyPrior | undefined = member.field("prior")?.value;
              if (!prior) return joints;
              if (!member.child("parameters"))
                return unavailable("jointTable", "body measurements for the prior");
              const anatomy: IAutoMovieCompilerQueryContext.IProjection<IAutoMovieHumanBodyAnatomy> =
                member.child("parameters")!.child("body")!.child("anatomy")!;
              return efforts(context, { type: "content", input: {
                joints: joints.value, prior, massKg: member.field("massKg")?.value,
                sex: anatomy.child("sex")?.value, stature: anatomy.child("stature")?.value,
              } });
            },
            solids: (): IProjection<"solids"> => {
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              const member = find(context, source)!;
              const bones = bind(context, { type: "content", input: drawing(member, rig.value) });
              if (!bones.success) return bones;
              const person = humanoid(context, { type: "content", input: rig.value });
              if (!person.success) return person;
              const geometry = solids(context, { type: "content", input: {
                layout: humanSegmentLayout(person.value), joints: person.value.joints, bones: bones.value,
              } });
              if (!geometry.success) return geometry;
              return { success: true, value: Object.fromEntries(
                geometry.value.map(({ carrier, shapes }) => [carrier.bone, shapes]),
              ) };
            },
            rig: (): IProjection<"rig"> => {
              const member = find(context, source) ?? skinHuman(context, source);
              if (!member)
                return unavailable("rig", "a registered Human or skin");
              const rig = resolveSkeleton(member);
              if (!rig.success) return rig;
              const bones = bind(context, { type: "content", input: drawing(member, rig.value) });
              if (!bones.success) return bones;
              const observations = member.field("segmentMasses")?.value;
              const anatomy = member.child("parameters")?.child("body")?.child("anatomy");
              // The jaw turns about the hinge of the skin that this person would have.
              const face = member.child("parameters") ? prepareHumanSurface(context, member, {
                piecesChord: HUMAN_REFERENCE_SAMPLING.piecesChord, detail: "coordinates",
              }, calibration, skeleton) : null;
              const hinge = face?.success && face.value.bind ? jaw(context, { type: "content", input: {
                parameters: face.value.parameters, bind: face.value.bind, ...(face.value.jaw ? { jaw: face.value.jaw } : {}),
              } }) : null;
              // Without a hinge the figure keeps the weights of its face, and the reason stands beside it.
              const reasons = [...unweighedParts(member), ...[face, hinge].flatMap((
                result,
              ) => result === null ? [] :
                [...(result.success ? [] : result.errors), ...(result.warnings ?? [])]
                  .map((error) => ({ ...error, severity: "warning" as const })))];
              const made = figure(context, { type: "content", input: {
                jaw: hinge?.success ? hinge.value : null,
                rig: rig.value, bones: bones.value,
                weights: {
                  observations: observations?.length ? observations : undefined,
                  massKg: member.field("massKg")?.value, prior: member.field("prior")?.value,
                },
                sex: anatomy?.child("sex")?.value, stature: anatomy?.child("stature")?.value,
              } });
              return made.success
                ? { ...made, value: { ...made.value, id: member.id }, warnings: [...reasons, ...(made.warnings ?? [])] } : made;
            },
            humanSegments: (): IProjection<"humanSegments"> => {
              const member = find(context, source);
              if (!member)
                return unavailable("humanSegments", "a registered Human");
              const observations = member.field("segmentMasses")?.value;
              told.push(...unweighedParts(member));
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              const bones = bind(context, { type: "content", input: drawing(member, rig.value) });
              if (!bones.success) return bones;
              const result = segments(context, { type: "content", input: {
                rig: rig.value, bones: bones.value, observations,
                massKg: member.field("massKg")?.value, prior: member.field("prior")?.value,
                stature: member.child("parameters")?.child("body")?.child("anatomy")?.child("stature")?.value,
              } });
              return result.success ? { ...result, value: { ...result.value, id: member.id } } : result;
            },
            profile: (): IProjection<"profile"> => {
              const member = find(context, source);
              if (!member) return unavailable("profile", "a registered Human");
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              const bones = bind(context, { type: "content", input: drawing(member, rig.value) });
              if (!bones.success) return bones;
              const observations = member.field("segmentMasses")?.value;
              const anatomy = member.child("parameters")?.child("body")?.child("anatomy");
              const made = profile(context, { type: "content", input: {
                rig: rig.value, bones: bones.value, sex: anatomy?.child("sex")?.value, stature: anatomy?.child("stature")?.value,
                observations: observations?.length ? observations : undefined,
                massKg: member.field("massKg")?.value, prior: member.field("prior")?.value,
              } });
              return made.success ? { ...made, value: { ...made.value, id: member.id } } : made;
            },
            control: (): IProjection<"control"> => {
              if (demand.type !== "control")
                return unavailable("control", "a channel");
              const joints: IProjection<"jointTable"> = results.jointTable!();
              if (!joints.success) return joints;
              for (const joint of joints.value.joints)
                for (const axis of joint.axes)
                  if (axis.path === demand.path && axis.range)
                    return { success: true, value: {
                      path: axis.path, unit: axis.unit, neutral: axis.neutral,
                      minimum: axis.range.min, maximum: axis.range.max, source: axis.range.source,
                    } };
              return unavailable("control", `a sourced range for ${demand.path}`);
            },
            kinematics: (): IProjection<"kinematics"> => {
              if (demand.type !== "kinematics")
                return unavailable("kinematics", "a clinical pose");
              const member = find(context, source);
              if (!member)
                return unavailable("kinematics", "a registered Human");
              const observations = demand.joints === undefined || member.child("bones") ? undefined : member.field("observations")?.value;
              const rig: IProjection<"skeleton"> = !observations?.length
                ? results.skeleton!()
                : paths(context, { type: "content", input: humanPosePaths(observations, demand) });
              if (!rig.success) return rig;
              const joints = controls(context, rig.value);
              if (!joints.success) return joints;
              return pose(context, { type: "content", input: { rig: rig.value, joints: joints.value, demand } });
            },
          };
          function read<Name extends keyof IAutoMovieModelProducts>(
            name: Name,
          ): IProjection<Name> {
            const operation: (() => IProjection<Name>) | undefined = results[name];
            if (!operation)
              return unavailable(name, `supported Human ${name} inputs`);
            const result: IProjection<Name> = operation();
            // A product that hands the same finding on itself keeps its own.
            const known: Set<string> = new Set((result.warnings ?? []).map((
              { segments, reason },
            ) => [...segments, reason].join(".")));
            return withHumanWarnings(told.filter(({ segments, reason }) => {
              const key: string = [...segments, reason].join(".");
              return !known.has(key) && known.add(key);
            }), result);
          }
          return read<Request[1]["type"]>(demand.type);
        },
      );
    }
    return {
      product,
      carry: (carrier, asked) => carryHuman(request, product, carrier, asked),
      archive: (_kind, preparation) =>
        request.run<IAutoMovieModelProducts.ISkinArchive, IAutoMovieModelReader.Finding>(
          {},
          (context: IAutoMovieCompilerQueryContext) =>
            registered.encode(context, preparation),
        ),
    };
  };
}

type ISurface = IAutoMovieCompilerQueryContext.IData<IAutoMovieDressingSurface>;

interface IPlacement {
  readonly vertices: readonly number[] | undefined;
  readonly neutral: IAutoMovieModelProducts["wearer"];
  readonly supports: Parameters<typeof placeDressingLayers>[1];
  readonly cuts: Parameters<typeof placeDressingLayers>[2];
  readonly centers: Readonly<Record<string, IAutoMovieVector3>>;
  readonly stance: IAutoMovieModelProducts.ILayer["stance"];
}

interface IModules extends IAutoMovieCompilerModel.IPolygonModules {
  readonly drawing: IPolygon;
}

interface IPolygon {
  readonly rig: IAutoMovieHumanSharedSkeleton;
  readonly observations: readonly IAutoMovieHumanInput.IObservation[];
}

interface ISolids {
  readonly layout: ReturnType<typeof humanSegmentLayout>;
  readonly joints: IAutoMovieModelProducts.IHumanoid["joints"];
  readonly bones: IAutoMovieModelProducts["polygonBind"];
}

interface ISegments {
  readonly rig: IAutoMovieHumanSharedSkeleton;
  readonly bones: IAutoMovieModelProducts["polygonBind"];
  readonly observations: readonly IAutoMovieHumanInput.ISegmentMass[] | undefined;
  readonly massKg: number | undefined;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
  /** Millimetres. */
  readonly stature: number | undefined;
}

interface IFigure extends Pick<ISegments, "rig" | "bones"> {
  /** What is known of the person's weight. */
  readonly weights: Pick<ISegments, "observations" | "massKg" | "prior">;
  readonly sex: IAutoMovieHumanBodyAnatomy["sex"];
  readonly stature: number | undefined;
  /** The hinge of the jaw, or `null` where it cannot be placed. */
  readonly jaw: IHumanJawJoint | null;
}

interface IDriven extends ISegments, Pick<IFigure, "sex"> {}

interface IPose {
  readonly rig: IAutoMovieHumanSharedSkeleton;
  readonly joints: IAutoMovieHumanJointTable;
  readonly demand: IAutoMovieCompilerModel.IKinematics;
}

interface ISection {
  readonly wearer: IAutoMovieModelProducts["wearer"];
  readonly vertices: readonly number[] | undefined;
  readonly name: string;
  readonly center: IAutoMovieVector3;
}

interface IBody {
  readonly anatomy: IAutoMovieHumanBodyAnatomy;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
}

interface IMeasure {
  readonly generated?: IAutoMovieHumanBodyMeasures;
  readonly massKg: number | undefined;
  readonly skeleton: IAutoMovieHumanSharedSkeleton;
  readonly anatomy: IAutoMovieModelProducts.IAnthropometry;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
  readonly extremities: IAutoMovieHumanExtremityDimensions | undefined;
  readonly headCircumference: number;
}

interface IEfforts {
  readonly joints: IAutoMovieHumanJointTable;
  readonly massKg: number | undefined;
  readonly prior: IAutoMovieHumanSurveyPrior;
  readonly sex: IAutoMovieHumanBodyAnatomy["sex"];
  readonly stature: number | undefined;
}

type IProjection<Name extends keyof IAutoMovieModelProducts> = IAutoMovieResult<
  IAutoMovieModelProducts[Name], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null
>;

type IQuery<Key, Name extends keyof IAutoMovieModelProducts> = (
  context: IAutoMovieCompilerQueryContext,
  key: IAutoMovieCompilerContentKey<Key>,
) => IProjection<Name>;

type IProjections = {
  [Name in keyof IAutoMovieModelProducts]?: () => IProjection<Name>;
};

function unavailable(
  name: string,
  expected: string,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>> {
  return {
    success: false,
    value: null,
    errors: [
      humanFinding(
        "human." + name,
        "unsupported",
        [],
        expected,
        `Cannot resolve ${name} without ${expected}.`,
      ),
    ],
  };
}

/** Tell that the masses of a person whose joints were measured come from a prior, where no part was weighed. */
function unweighedParts(
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>,
): readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  if (
    member.field("segmentMasses")?.value?.length ||
    !(member.child("bones") ||
    member.child("observations")?.child(0))
  )
    return [];
  return [{
    ...humanFinding("human.humanSegments", "unsupported", ["segmentMasses"],
      "measured masses for every physical carrier, including the fingers",
      "The joints of this person were measured, but no part was weighed. A prior gives the masses."),
    severity: "warning",
  }];
}

function site(
  source: IAutoMovieCompilerModel.IProduct[0]
): IAutoMovieCompilerRequest.ISite {
  if (typeof source === "string")
    return { selection: { target: "human", id: source } };
  if ("target" in source) return { selection: source };
  return "type" in source ? { local: source } : {};
}

function find(
  context: IAutoMovieCompilerQueryContext,
  source: IAutoMovieCompilerModel.IProduct[0],
): IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined {
  if (typeof source === "string") return context.member("human", source);
  if ("target" in source)
    return source.target === "human" ? context.member("human", source.id, source.scope) : undefined;
  return "type" in source && source.type === "human"
    ? context.member("human", source.id)
    : undefined;
}
