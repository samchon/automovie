import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryModel,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanBranch,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanEyeTurn,
  IAutoMovieHumanInput,
  IAutoMovieHumanJointRange,
  IAutoMovieHumanPolygonLook,
  IAutoMovieHumanProducts,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieHumanBodyAnatomy } from "../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { admitFigureBranches } from "../figure-rig/admitFigureBranches";
import { bindFigureBranches } from "../figure-rig/bindFigureBranches";
import { extendFigureRig } from "../figure-rig/extendFigureRig";
import { figurePalms } from "../figure-rig/figurePalms";
import { figureRig } from "../figure-rig/figureRig";
import { figureWarnings } from "../figure-rig/figureWarnings";
import { installShoulderBorder } from "../figure-rig/installShoulderBorder";
import { skinHuman } from "../figure-rig/skinHuman";
import { HUMAN_JOINT_FOLLOWS } from "../humanoid-rom/HUMAN_JOINT_FOLLOWS";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import { humanJointLimits } from "../humanoid-rom/humanJointLimits";
import { settleHumanFollows } from "../humanoid-rom/settleHumanFollows";
import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_FOOT_SITES } from "./HUMAN_FOOT_SITES";
import { HUMAN_MEASURES } from "./HUMAN_MEASURES";
import type { HumanMeasureOf } from "./HumanMeasureOf";
import type { IHumanFaceMarks } from "./IHumanFaceMarks";
import type { IHumanHumanoid } from "./IHumanHumanoid";
import type { IHumanJawJoint } from "./IHumanJawJoint";
import type { IHumanPolygonContacts } from "./IHumanPolygonContacts";
import type { IHumanRings } from "./IHumanRings";
import type { IHumanSegments } from "./IHumanSegments";
import { carryHuman } from "./carryHuman";
import { fillHumanMeasureInput } from "./fillHumanMeasureInput";
import { humanAnthropometry } from "./humanAnthropometry";
import { humanBodyMeasure } from "./humanBodyMeasure";
import { humanFaceMarks } from "./humanFaceMarks";
import { humanFinding } from "./humanFinding";
import { humanFootSite } from "./humanFootSite";
import { humanHumanoid } from "./humanHumanoid";
import { humanJawJoint } from "./humanJawJoint";
import { humanMaterialSite } from "./humanMaterialSite";
import { humanMeasureInput } from "./humanMeasureInput";
import { humanMotionMeasure } from "./humanMotionMeasure";
import { humanObservedSkeleton } from "./humanObservedSkeleton";
import { humanPolygon } from "./humanPolygon";
import { humanPolygonAttachments } from "./humanPolygonAttachments";
import { humanPolygonBind } from "./humanPolygonBind";
import { humanPolygonContacts } from "./humanPolygonContacts";
import { humanPolygonModel } from "./humanPolygonModel";
import { humanPolygonModules } from "./humanPolygonModules";
import { humanPolygonProfile } from "./humanPolygonProfile";
import { humanResult } from "./humanResult";
import { humanRigObservations } from "./humanRigObservations";
import { humanRings } from "./humanRings";
import { humanSegmentGeometry } from "./humanSegmentGeometry";
import { humanSegmentLayout } from "./humanSegmentLayout";
import { humanSegmentMasses } from "./humanSegmentMasses";
import { humanSegmentProperties } from "./humanSegmentProperties";
import { humanSegments } from "./humanSegments";
import { humanSiteBone } from "./humanSiteBone";
import { humanStandingPositions } from "./humanStandingPositions";
import { humanTailorMeasurements } from "./humanTailorMeasurements";
import { installHumanHeadLayout } from "./installHumanHeadLayout";
import { installHumanJawIncisors } from "./installHumanJawIncisors";
import { installHumanParameters } from "./installHumanParameters";
import { installModelSkin } from "./installModelSkin";
import { materialSiteInput } from "./materialSiteInput";
import { materialSiteMesh } from "./materialSiteMesh";
import { missingHumanWeight } from "./missingHumanWeight";
import { passHumanFindings } from "./passHumanFindings";
import { prepareHumanSurface } from "./prepareHumanSurface";
import { prepareModelSkin } from "./prepareModelSkin";
import { withHumanWarnings } from "./withHumanWarnings";

/** Register independent, content-keyed reads. Only the enclosing request sees the source. */
export function installHumanModel(
  registry: IAutoMovieCompilerRegistry,
  factories?: IAutoMovieHumanPartFactories,
  host?: IAutoMovieCompilerModelProvider.IHost,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModelProvider.IView {
  const assemble: IAutoMovieCompilerModelProvider.Assemble = host
    ? host.assemble
    : (_context, input) => AutoMovieGeometryModel.assembleModel(input);
  const headLayout = installHumanHeadLayout(registry, factories);
  const border = installShoulderBorder(registry);
  const registered: ReturnType<typeof installModelSkin> = installModelSkin(
    registry,
    factories,
    assemble,
    border,
  );
  const measureBody = (input: IBody): IProjection<"anthropometry"> =>
    humanResult("human.anthropometry", humanAnthropometry(input.anatomy, input.prior));
  const observeSkeleton = (rows: readonly IAutoMovieHumanInput.IObservation[]): IProjection<"skeleton"> =>
    humanResult("human.skeleton", humanObservedSkeleton(rows));
  const body = registry.register<IBody, IAutoMovieModelProducts.IAnthropometry, IAutoMovieModelReader.Finding>({
    name: "human.anthropometry", execute: (_context, key) => measureBody(key.input),
  });
  const skeleton = registry.register<
    readonly IAutoMovieHumanInput.IObservation[], IAutoMovieHumanSharedSkeleton, IAutoMovieModelReader.Finding
  >({
    name: "human.skeleton", execute: (_context, key) => observeSkeleton(key.input),
  });
  const calibration = installHumanParameters(registry, body, factories);
  const surfaceCalibration = installHumanParameters(
    undefined, (context, key) => context.service("human.anthropometry", measureBody, key.input), factories,
  );
  const surfaceSkeleton: typeof skeleton = (context, key) =>
    context.service("human.skeleton", observeSkeleton, key.input);
  const rings = registry.register<
    Parameters<typeof humanRings>[0], IHumanRings, IAutoMovieModelReader.Finding, IHumanRings | null
  >({
    name: "human.rings",
    execute: (
      _context: IAutoMovieCompilerQueryContext,
      key: IAutoMovieCompilerContentKey<Parameters<typeof humanRings>[0]>,
    ): ReturnType<typeof humanRings> =>
      humanRings(key.input),
  });
  type Surface = ReturnType<typeof materialSiteInput>;
  const footSite = registry.register<
    Parameters<typeof humanFootSite>[0], IAutoMovieModelProducts.ISite, IAutoMovieModelReader.Finding
  >({
    name: "human.footSite",
    execute: (_context, key) => humanFootSite(key.input),
  });
  const siteMesh = registry.register<
    Surface, Extract<ReturnType<typeof materialSiteMesh>, { success: true }>["value"], IAutoMovieModelReader.Finding
  >({
    name: "human.materialSiteMesh",
    execute: (_context, key) => materialSiteMesh(key.input),
  });
  const material = registry.register<
    { site: IAutoMovieCompilerModel.ISite["site"]; surface: Surface },
    IAutoMovieModelProducts.ISite, IAutoMovieModelReader.Finding
  >({
    name: "human.site",
    execute: (context, key) =>
      humanMaterialSite(
        key.input.site,
        siteMesh(context, { input: key.input.surface }),
      ),
  });
  const bind: IQuery<IPolygon, "polygonBind"> = registry.register<
    IPolygon, IAutoMovieModelProducts["polygonBind"], IAutoMovieModelReader.Finding, IAutoMovieModelProducts["polygonBind"] | null
  >({
    name: "human.polygonBind",
    execute: (_context, key) =>
      humanPolygonBind(key.input.rig, key.input.observations),
  });
  type Bands = Pick<IAutoMovieModelProducts["polygon"], "parts">;
  const polygon = registry.register<IPolygon, Bands, IAutoMovieModelReader.Finding, Bands | null>(
    {
      name: "human.polygon",
      execute: (
        context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<IPolygon>,
      ): ReturnType<typeof humanPolygon> => {
        const bones = bind(context, key);
        if (bones.value === null) return passHumanFindings<never>(bones, null);
        const surface = rings(context, { input: bones.value });
        if (!bones.success || !surface.success) {
          const mesh = humanPolygon(surface);
          return passHumanFindings(bones, mesh.value, mesh);
        }
        const person = humanoid(context, { input: key.input.rig });
        // The rig asks for the same solids, so their hulls are built once for both. A body without
        // them is drawn all the same.
        const bands = person.success ? solids(context, { input: {
          layout: humanSegmentLayout(person.value), joints: person.value.joints, bones: bones.value,
        } }) : null;
        return humanPolygon(surface, bands?.success ? bands.value : []);
      },
    },
  );
  const humanoid = registry.register<
    IAutoMovieHumanSharedSkeleton, IHumanHumanoid, IAutoMovieModelReader.Finding
  >({
    name: "human.humanoid",
    execute: (_context, key) => ({
      success: true,
      value: humanHumanoid(key.input),
    }),
  });
  const attachments = registry.register<
    Parameters<typeof humanPolygonAttachments>[0],
    ReturnType<typeof humanPolygonAttachments>["value"],
    IAutoMovieModelReader.Finding
  >({
    name: "human.polygonAttachments",
    execute: (_context, key) => humanPolygonAttachments(key.input),
  });
  const attachedModules = registry.register<
    readonly IAutoMovieHumanProducts.IPolygonAttachment[], IAutoMovieModelProducts["polygonModules"],
    IAutoMovieModelReader.Finding
  >({
    name: "human.attachedModules",
    execute: (_context, key) => ({
      success: true,
      value: bindFigureBranches(key.input).map(
        ({ name, joint, positions, indices }) => ({
          bone: name,
          carrier: joint,
          positions,
          indices,
        }),
      ),
    }),
  });
  const solids = registry.register<
    ISolids, Parameters<typeof humanSegmentProperties>[0], IAutoMovieModelReader.Finding
  >({
    name: "human.segmentGeometry",
    execute: (context, key) => {
      const surface = rings(context, {
        input: key.input.bones,
      });
      if (!surface.success) return { ...surface, value: null };
      return humanSegmentGeometry({
        ...key.input,
        modules: surface.value.modules,
      });
    },
  });
  const properties = registry.register<
    ISolids, Parameters<typeof humanSegments>[0], IAutoMovieModelReader.Finding
  >({
    name: "human.segmentProperties",
    execute: (context, key) => {
      const geometry = solids(context, key);
      return geometry.success
        ? humanSegmentProperties(geometry.value)
        : geometry;
    },
  });
  const segments = registry.register<
    ISegments, IHumanSegments, IAutoMovieModelReader.Finding
  >({
    name: "human.segments",
    execute: (context, key) => {
      const { shape, observations, massKg, prior, stature } = key.input;
      const measured = humanSegmentMasses(
        observations?.length ? shape.layout.map(({ bone }) => bone) : [],
        observations ?? [],
        massKg,
        prior,
        stature === undefined ? undefined : stature / 1000,
      );
      if (!measured.success) return measured;
      const geometry = properties(context, { input: shape });
      if (!geometry.success)
        return withHumanWarnings(measured.warnings, geometry);
      return withHumanWarnings(
        measured.warnings,
        humanSegments(geometry.value, measured.value),
      );
    },
  });
  const incisors = installHumanJawIncisors(registry);
  const jaw = registry.register<
    Parameters<typeof humanJawJoint>[0] & { readonly analytic?: boolean },
    IHumanJawJoint,
    IAutoMovieModelReader.Finding
  >({
    name: "human.jaw",
    execute: (
      context: IAutoMovieCompilerQueryContext,
      key: IAutoMovieCompilerContentKey<Parameters<typeof humanJawJoint>[0] & { readonly analytic?: boolean }>,
    ): ReturnType<typeof humanJawJoint> =>
      humanJawJoint(
        key.input,
        "human.rig",
        factories,
        headLayout(context),
        incisors(context),
        key.input.analytic === true,
      ),
  });
  const figure: IQuery<IFigure, "rig"> = registry.register<
    IFigure, IAutoMovieModelProducts["rig"], IAutoMovieModelReader.Finding
  >({
    name: "human.rig",
    execute: (context, key) => {
      const { rig, bones, weights, mass, sex, stature, jaw: hinge, face, eyeTurn, jointRanges, ageYears } = key.input;
      const person = humanoid(context, { input: rig });
      if (!person.success) return person;
      const { joints } = person.value;
      const shape: ISolids = { layout: humanSegmentLayout(person.value), joints, bones };
      const geometry = solids(context, { input: shape });
      if (!geometry.success) return geometry;
      const omitMass: boolean = mass === "omit" || mass === "rig";
      const masses = omitMass
        ? { success: true as const, value: null, warnings: [] }
        : weights.massKg === undefined && weights.prior === undefined && !weights.observations?.length
          ? { success: false as const, value: null, warnings: [], errors: [missingHumanWeight()] }
          : segments(context, { input: { shape, stature, ...weights } });
      // Without a weight the masses are unknown, and the figure moves without them.
      const unweighed = [
        ...(masses.warnings ?? []),
        ...(masses.success ? [] : masses.errors.map((error) => ({ ...error, severity: "warning" as const }))),
      ];
      const axes = new Map(person.value.bones.flatMap((
        { bone, axes },
      ): [string, IHumanJointAxes][] => axes ? [[bone, axes]] : []));
      const palms = figurePalms({ joints, axes, solids: geometry.value });
      try {
        const made = figureRig("human", {
          joints, solids: geometry.value, palms: palms.regions, jaw: hinge, face, eyeTurn, segments: masses.value?.segments ?? null,
          axes,
          limits: humanJointLimits(jointRanges),
          follows: settleHumanFollows(HUMAN_JOINT_FOLLOWS, (bone) => {
            const [x, y, z] = joints.find((joint) => joint.bone === bone)?.position ?? [];
            return x === undefined || y === undefined || z === undefined ? undefined : { x, y, z };
          }),
          person: masses.success && masses.value !== null && sex && stature ? {
            male: sex === "male", height: stature / 1000, mass: masses.value.mass, age: ageYears,
          } : null,
        }, border(context));
        return { success: true, value: made, warnings: [...unweighed, ...palms.warnings, ...figureWarnings(made, ageYears, face !== null)] };
      } catch (error) {
        return {
          success: false, value: null,
          errors: [humanFinding("human.rig", "unsupported", [], "a figure whose parts, tips and faces are measured",
            error instanceof Error ? error.message : "Invalid figure.")],
        };
      }
    },
  });
  const modules: IQuery<IPolygon, "polygonModules"> = registry.register<
    IPolygon, IAutoMovieModelProducts["polygonModules"], IAutoMovieModelReader.Finding, IAutoMovieModelProducts["polygonModules"] | null
  >({
    name: "human.polygonModules",
    execute: (context, key) => {
      const rig = humanoid(context, { input: key.input.rig });
      if (!rig.success) return rig;
      const mesh = polygon(context, key);
      if (mesh.value === null) return passHumanFindings<never>(mesh, null);
      const kept = humanPolygonModules(rig.value, mesh.value);
      return passHumanFindings(mesh, kept.value, kept);
    },
  });
  const contacts = registry.register<
    IPolygonProfile, IHumanPolygonContacts, IAutoMovieModelReader.Finding
  >({
    name: "human.polygonContacts",
    execute: (context, key) => {
      const { jointRanges, branches } = key.input;
      const drawn = polygonParts(context, key.input);
      if (!drawn.success) return { ...drawn, value: null };
      const { person, bones, parts } = drawn.value;
      const geometry = solids(context, { input: {
        layout: humanSegmentLayout(person), joints: person.joints, bones,
      } });
      if (!geometry.success) return geometry;
      const profile = humanPolygonProfile({
        solids: geometry.value,
        axes: new Map(person.bones.flatMap(({ bone, axes }): [string, IHumanJointAxes][] => axes ? [[bone, axes]] : [])),
        jointRanges, branches,
      }, border(context));
      return humanPolygonContacts(humanPolygonContacts.input(profile, parts.map(({ bone }) => bone)));
    },
  });
  /** The parts of the person with those attached to it. A body without any asks for no attachment. */
  function polygonParts(
    context: IAutoMovieCompilerQueryContext,
    { rig, observations, branches }: IPolygonProfile,
  ): IAutoMovieResult<IPolygonParts, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, IPolygonParts | null> {
    const input: IPolygon = { rig, observations };
    const person = humanoid(context, { input: rig });
    if (!person.success) return person;
    const parts = modules(context, { input });
    if (parts.value === null) return passHumanFindings<never>(parts, null);
    const bones = bind(context, { input });
    // The module query has already carried the bind and section findings.
    if (bones.value === null) return passHumanFindings<never>(bones, null);
    const known = { person: person.value, bones: bones.value };
    if (!branches?.length)
      return passHumanFindings<IPolygonParts>(parts, { ...known, parts: parts.value, extra: { bones: [], attachments: [] } });
    const extra = attachments(context, { input: { branches, joints: person.value.joints } });
    if (!extra.success)
      return passHumanFindings<IPolygonParts>(parts,
        { ...known, parts: parts.value, extra: { bones: [], attachments: [] } }, extra);
    const added = attachedModules(context, { input: extra.value.attachments });
    return passHumanFindings<IPolygonParts>(parts,
      { ...known, parts: added.success ? [...parts.value, ...added.value] : parts.value, extra: extra.value },
      withHumanWarnings(extra.warnings, added));
  }
  const polygonModel = registry.register<
    IPolygonModel, IAutoMovieCompilerModelProvider.IAssembly, IAutoMovieModelReader.Finding,
    IAutoMovieCompilerModelProvider.IAssembly | null
  >({
    name: "human.polygonModel",
    execute: (context, key) => {
      const { look, eyeTurn, ...profile } = key.input;
      const drawn = polygonParts(context, profile);
      if (drawn.value === null) return passHumanFindings<never>(drawn, null);
      const { person, bones, parts, extra } = drawn.value;
      const surface = rings(context, { input: bones });
      if (surface.value === null) return passHumanFindings<never>(surface, null);
      // A body without solids is drawn all the same, and then nothing tells what may meet.
      const met = drawn.success ? contacts(context, { input: profile }) : null;
      const { modules: sections, parts: figureParts } = surface.value;
      const { value, warnings } = humanPolygonModel({
        bones: [...person.bones, ...extra.bones],
        modules: parts,
        attachments: extra.attachments,
        figure: figureParts,
        // A ring states half of its depth.
        depth: 2 * (sections.find(({ bone }) => bone === figureParts.pressed)?.rings[0]?.depth ?? 0),
        contacts: met?.value ?? null,
        eyeTurn,
        look,
      });
      return passHumanFindings(drawn, value, { success: true, value, warnings: [
        ...met?.warnings ?? [],
        ...!met || met.success ? [] : met.errors.map((error) => ({ ...error, severity: "warning" as const })),
        ...warnings,
      ] });
    },
  });
  type IMeasureInput = ReturnType<typeof humanMeasureInput>;
  const dimension: IQuery<IMeasureInput, "bodyMeasure"> = registry.register<
    IMeasureInput, number, IAutoMovieModelReader.Finding
  >({
    name: "human.bodyMeasure",
    execute: (_context, key) =>
      humanResult("human.bodyMeasure", humanBodyMeasure(key.input)),
  });
  const measure: IQuery<IMeasure, "measure"> = registry.register<IMeasure, IAutoMovieModelProducts["measure"], IAutoMovieModelReader.Finding>(
    {
      name: "human.measure",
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
  return (
    request: IAutoMovieCompilerRequest,
  ): IAutoMovieCompilerModelProvider.IView => {
    function product<const Request extends IAutoMovieCompilerModel.IProduct>(
      ...args: Request
    ): IAutoMovieResult<
      IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
      IAutoMovieModelProducts[Request[1]["type"]] | null
    > {
      const [source, demand]: IAutoMovieCompilerModel.IProduct = args;
      return request.run<
        IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieModelReader.Finding, IAutoMovieModelProducts[Request[1]["type"]] | null
      >(
        site(source),
        (
          context: IAutoMovieCompilerQueryContext,
        ): IProjection<Request[1]["type"]> => {
          // Each projection observes the fields it actually needs, once in this request.
          function assembleScene(
            draft: IAutoMovieResult<IAutoMovieCompilerModelProvider.IAssembly,
              IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
              IAutoMovieCompilerModelProvider.IAssembly | null>,
          ): IProjection<"scene"> {
            if (!draft.value) return passHumanFindings<never>(draft, null);
            const made = assemble(context, draft.value);
            return passHumanFindings(draft, made.value, made);
          }
          function assembleSkin<T extends Pick<IAutoMovieModelProducts["skin"], "model">>(
            skin: IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>,
          ): IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, T | null> {
            if (!skin.success) return skin;
            const made = assemble(context, skin.value.model);
            return passHumanFindings<T>(skin, made.value && { ...skin.value, model: made.value }, made);
          }
          function prepareWearer(): IProjection<"skinPreparation"> {
            const member = find(context, source);
            return member ? prepareFigure(member) : results.skinPreparation!();
          }
          let neutralWearer: IProjection<"wearer"> | undefined;
          function resolveWearer(): IProjection<"wearer"> {
            const prepared = hear(prepareWearer());
            if (!prepared.success) return prepared;
            const asked = demand.type === "wearer" ? demand : undefined;
            let draw: (() => ReturnType<typeof registered.skin>) | undefined;
            const binding = hear(registered.wearer(context, prepared.value, asked?.stance,
              asked?.draw ? (read) => { draw = read; } : undefined));
            if (!binding.success) return binding;
            const { neutral, vertices } = binding.value;
            const value = { ...neutral, vertices, skin: "body" };
            if (!draw) return { success: true, value };
            const skin = hear(draw());
            return skin.success
              ? { success: true, value: { ...value, drawing: { model: skin.value.model, skin: value.skin } } }
              : skin;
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
                ...foot, heel: AutoMovieGeometryVector3.add(row.center, foot.heel),
                heelMiddle: AutoMovieGeometryVector3.add(row.center, foot.heelMiddle),
                ballMiddle: AutoMovieGeometryVector3.add(row.center, foot.ballMiddle),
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
          /** The measures that the person is built with, whose warnings go with every product of this read. */
          function admit(member: Member): ReturnType<typeof calibration.admit> {
            return hear(calibration.admit(context, member));
          }
          // The generated figure and its jaw use the same measurements and stations
          // in this request. Keep the two answers with their original findings.
          let calibrationForJaw: { member: Member; read: typeof calibration } | undefined;
          /** The surface of a Human without a skin of its own: one demand, so that dressing, sections and rig read one surface. */
          function prepareFigure(
            member: Member,
            needIdentity: boolean = true,
          ): ReturnType<typeof prepareHumanSurface> {
            const type = typeof source === "string" ? "human" : "target" in source ? source.target :
              "type" in source ? source.type : undefined;
            return prepareHumanSurface(context, member, { accuracy: HUMAN_SKIN_ACCURACY, detail: "coordinates" },
              demand.type === "rig" ? (calibrationForJaw?.member === member ? calibrationForJaw.read : calibration) : surfaceCalibration,
              demand.type === "rig" ? skeleton : surfaceSkeleton, undefined, type === "skin" ? ["human"] : [], needIdentity);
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
            const admitted = admit(member);
            if (!admitted.success) return admitted;
            const result = calibration.generate(context, admitted.value);
            if (demand.type === "rig" && result.success)
              calibrationForJaw = { member, read: {
                stations: calibration.stations,
                admit: () => admitted,
                generate: (current, parameters) => parameters === admitted.value
                  ? result : calibration.generate(current, parameters),
              } };
            cached = result;
            return result;
          }
          function resolveSkeleton(member: Member): IProjection<"skeleton"> {
            if (member.child("bones") || member.child("observations")?.child(0)) {
              const result = stations(member);
              if (!result.success) return result;
              return skeleton(context, { input: humanRigObservations(result.value, "T") });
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
          /** The ordinary body never needs the attached surfaces or their model-space positions. */
          function extraModules(
            member: Member,
            rig: IAutoMovieHumanSharedSkeleton,
          ): IProjection<"polygonModules"> {
            const branches = member.field("branches")?.value;
            if (!branches?.length) return { success: true, value: [] };
            const person = humanoid(context, { input: rig });
            if (!person.success) return person;
            const extra = hear(attachments(context, { input: { branches, joints: person.value.joints } }));
            if (!extra.success) return extra;
            return attachedModules(context, { input: extra.value.attachments });
          }
          const results: IProjections = {
            tailorMeasurements: () => {
              const member = find(context, source);
              if (!member)
                return unavailable("tailorMeasurements", "a registered Human");
              const anatomy = results.anthropometry!();
              if (!anatomy.success) return anatomy;
              if (member.child("parameters")?.child("design")) {
                const admitted = admit(member);
                if (!admitted.success) return admitted;
                const feet = admitted.value.extremities!.feet!;
                return humanTailorMeasurements(anatomy.value, feet.left.ankleHeight, feet.right.ankleHeight,
                  AutoMovieHumanBodyAnatomy.resolve(admitted.value), true);
              }
              const feet = member.child("parameters")?.child("extremities")?.child("feet");
              const left: number | undefined = feet?.child("left")?.child("ankleHeight")?.value;
              const right: number | undefined = feet?.child("right")?.child("ankleHeight")?.value;
              const direct = left === undefined || right === undefined ? undefined : humanTailorMeasurements(anatomy.value, left, right);
              if (direct?.success) return direct;
              // Omitted tapes and ankles resolve through the same body-anatomy law as
              // the skeleton. A tape that the survey prior should have given is named.
              const admitted = admit(member);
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
              const prepared = hear(prepareFigure(member));
              return prepared.success ? registered.sections(context, prepared.value) : prepared;
            },
            skinPreparation: (): IProjection<"skinPreparation"> =>
              prepareModelSkin(context, source, surfaceCalibration, surfaceSkeleton),
            appearance: (): IProjection<"appearance"> => {
              if (demand.type !== "appearance")
                return unavailable("appearance", "a skin appearance request");
              const author: Parameters<typeof registered.appearance>[2] = {};
              const prepared = prepareModelSkin(context, source, surfaceCalibration, surfaceSkeleton, (
                parameters,
              ) => {
                const pigment = parameters.child("pigmentation")?.value;
                if (pigment) author.pigmentation = pigment;
                const surface = parameters.child("appearance");
                const attachments = surface?.child("attachments")?.value;
                if (surface) author.appearance = {
                  ...(attachments && { attachments }),
                  skin: surface.child("skin")!.value,
                  hair: surface.child("hair")!.value,
                  browPair: surface.child("browPair")!.value,
                  lashPair: surface.child("lashPair")!.value,
                };
              });
              if (!prepared.success) return prepared;
              if (!author.appearance && !author.pigmentation) {
                const drawing = registered.drawing(context, prepared.value);
                return withHumanWarnings(prepared.warnings, passHumanFindings<IAutoMovieModelProducts.IAppearance>(
                  drawing, drawing.value && { model: drawing.value.model, losses: [] },
                ));
              }
              return withHumanWarnings(prepared.warnings,
                assembleSkin(registered.appearance(context, prepared.value, author, demand.size)));
            },
            skin: (): IProjection<"skin"> => {
              const prepared: IProjection<"skinPreparation"> = results.skinPreparation!();
              if (!prepared.success) return prepared;
              return withHumanWarnings(prepared.warnings, registered.drawing(context, prepared.value));
            },
            wearer: (): IProjection<"wearer"> => {
              neutralWearer ??= resolveWearer();
              return neutralWearer;
            },
            wearerSkin: (): IProjection<"wearerSkin"> => {
              const prepared = prepareWearer();
              return prepared.success ? withHumanWarnings(prepared.warnings, registered.wearerSkin(context, prepared.value, demand.type === "wearerSkin" ? demand.deviation : undefined)) : prepared;
            },
            section: (): IProjection<"section"> => {
              if (demand.type !== "section") return unavailable("section", "a section name");
              const result = results.wearer!();
              if (!result.success) return result;
              const { joints, rings, vertices } = result.value;
              const name = demand.name;
              const ring = rings && Object.hasOwn(rings, name) ? rings[name] : undefined;
              const center = ring ? AutoMovieGeometryGarment.ringCenter(ring)
                : Object.hasOwn(joints, name) ? joints[name] : undefined;
              if (!center) return unavailable("section", `a named ring or joint for ${name}`);
              const accepted = vertices && new Set(vertices);
              const section = AutoMovieGeometryGarment.garmentWearerSection(accepted
                ? { ...result.value, accepts: (row) => accepted.has(row) } : result.value)(center);
              return section.success ? { success: true, value: section.value, warnings: result.warnings } : {
                success: false, value: null, warnings: result.warnings,
                errors: section.errors.map(({ reason, expected }) =>
                  humanFinding("human.section", "closure", ["section", name], expected, reason)),
              };
            },
            scene: (): IProjection<"scene"> => {
              if (typeof source !== "string" && (
                ("type" in source && source.type === "skin") || ("target" in source && source.target === "skin")
              )) {
                const skin: IProjection<"skin"> = results.skin!();
                return passHumanFindings(skin, skin.value?.model ?? null);
              }
              return results.polygon!();
            },
            humanoid: (): IProjection<"humanoid"> => {
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              const result = humanoid(context, { input: rig.value });
              if (!result.success) return result;
              const { joints } = result.value;
              const bones = result.value.bones.map(({ bone, parent, rest }) => ({ bone, parent, rest }));
              const branches = find(context, source)!.field("branches")?.value;
              if (!branches?.length)
                return { success: true, value: { bones, joints } };
              const extra = hear(attachments(context, { input: { branches, joints } }));
              if (!extra.success) return extra;
              return { success: true, value: {
                bones: [...bones, ...extra.value.bones], joints, attachments: extra.value.attachments,
              } };
            },
            site: (): IProjection<"site"> => {
              const bone: string | null = demand.type === "site" ? humanSiteBone(demand.site) : null;
              if (demand.type !== "site" || bone === null)
                return unavailable("site", "a named place on the surface of a person");
              const member = find(context, source);
              if (!member) return unavailable("site", "a registered Human");
              const footSpec = HUMAN_FOOT_SITES[demand.site];
              const surface: Surface | null = footSpec ? null : materialSiteInput(demand.site, []);
              const names: readonly string[] = surface?.names ?? footSpec!.joints;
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
                return footSite(context, { input: { site: demand.site, observations } });
              return material(context, { input: {
                site: demand.site, surface: { ...surface, observations },
              } });
            },
            polygonBind: (): IProjection<"polygonBind"> => {
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              return bind(context, { input: drawing(find(context, source)!, rig.value) });
            },
            polygonModules: (): IProjection<"polygonModules"> => {
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              const member = find(context, source)!;
              const base = modules(context, { input: drawing(member, rig.value) });
              if (base.value === null) return base;
              const extra = extraModules(member, rig.value);
              return passHumanFindings(base, extra.value?.length ? [...base.value, ...extra.value] : base.value, extra);
            },
            polygon: (): IProjection<"polygon"> => {
              const rig: IProjection<"skeleton"> = results.skeleton!();
              if (!rig.success) return rig;
              const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> = find(context, source)!;
              const branches = member.field("branches")?.value;
              const look = demand.type === "polygon" ? demand : null;
              const draw = polygonModel(context, { input: {
                ...drawing(member, rig.value),
                branches: branches?.length ? branches : undefined,
                jointRanges: member.child("parameters")?.child("body")?.child("jointRanges")?.value,
                // Only the marks of a face follow the eyes.
                eyeTurn: look?.face
                  ? member.child("parameters")?.child("head")?.child("face")?.child("eyeTurn")?.value : undefined,
                look: look?.colors || look?.hair || look?.face ? {
                  ...(look.colors && { colors: look.colors }), ...(look.hair && { hair: look.hair }),
                  ...(look.face && { face: true }),
                } : undefined,
              } });
              return assembleScene(draw.value !== null
                ? { ...draw, value: { ...draw.value, id: member.id, name: member.id } }
                : draw);
            },
            anthropometry: (): IProjection<"anthropometry"> => {
              const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined = find(context, source);
              if (!member)
                return unavailable("anthropometry", "a registered Human");
              if (!member.child("parameters"))
                return unavailable("anthropometry", "body measurements");
              return hear(body(context, { input: {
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
              if (
                member.child("bones") && HUMAN_MEASURES[demand.name].type === "joint"
              ) {
                const rig = results.skeleton!();
                if (!rig.success) return rig;
                return humanResult("human.bodyMeasure", humanBodyMeasure({
                  type: "standing", name: demand.name as HumanMeasureOf<"joint">, positions: humanStandingPositions(rig.value),
                }));
              }
              if (
                !member.child("parameters") && HUMAN_MEASURES[demand.name].type !== "mass"
              )
                return unavailable("bodyMeasure", "body measurements");
              const input = humanMeasureInput(member, demand.name);
              if (
                (input.type === "head" || input.type === "pair") && member.child("parameters")?.child("design")
              ) {
                const resolved = admit(member);
                if (!resolved.success) return resolved;
                const projected = input.type === "head"
                  ? { ...input, value: undefined }
                  : { ...input, left: undefined, right: undefined };
                return dimension(context, { input: fillHumanMeasureInput(projected, resolved.value) });
              }
              if ((input.type === "head" && input.value === undefined) ||
                  (input.type === "pair" && (input.left === undefined || input.right === undefined))) {
                const admitted = admit(member);
                return admitted.success
                  ? dimension(context, { input: fillHumanMeasureInput(input, admitted.value) })
                  : admitted;
              }
              // Keep direct reads narrow. Only generate an unobserved subject
              // for joint positions or missing tapes without a declared prior.
              if ((input.type === "joint" || (input.type === "tape" && !member.child("prior") &&
                  input.anatomy[HUMAN_MEASURES[input.name].field] === undefined)) &&
                  !member.child("bones") && !member.child("observations")?.child(0)) {
                const result = generated(member);
                if (!result.success) return result;
                if (input.type === "joint")
                  return humanResult("human.bodyMeasure", humanBodyMeasure({
                    type: "standing", name: input.name, positions: humanStandingPositions(result.value.skeleton),
                  }));
                const key = HUMAN_MEASURES[input.name].field;
                return dimension(context, { input: {
                  ...input, anatomy: { [key]: result.value.measures[key] },
                } });
              }
              return dimension(context, { input });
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
              const admitted = admit(member);
              if (!admitted.success) return admitted;
              return measure(context, { input: {
                skeleton: rig.value, anatomy: anatomy.value, prior: member.field("prior")?.value,
                ...(cached?.success ? { generated: cached.value.measures } : {}),
                massKg: member.field("massKg")?.value,
                extremities: admitted.value.extremities,
                headCircumference: admitted.value.head.circumference,
              } });
            },
            solids: (): IProjection<"solids"> => {
              const rig = results.skeleton!();
              if (!rig.success) return rig;
              const member = find(context, source)!;
              const bones = bind(context, { input: drawing(member, rig.value) });
              if (!bones.success) return { ...bones, value: null };
              const person = humanoid(context, { input: rig.value });
              if (!person.success) return person;
              const geometry = solids(context, { input: {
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
              const bones = bind(context, { input: drawing(member, rig.value) });
              if (!bones.success) return { ...bones, value: null };
              const observations = member.field("segmentMasses")?.value;
              const anatomy = member.child("parameters")?.child("body")?.child("anatomy");
              const rigMass: "omit" | "rig" | undefined = demand.type === "rig" && "mass" in demand
                && ((demand as { readonly mass?: unknown }).mass === "omit" || (demand as { readonly mass?: unknown }).mass === "rig")
                ? (demand as { readonly mass: "omit" | "rig" }).mass
                : undefined;
              // The jaw turns about the hinge of the skin that this person would have.
              const face = member.child("parameters") ? prepareFigure(member, false) : null;
              const hinge = face?.success && face.value.bind ? jaw(context, { input: {
                parameters: jawParameters(face.value.parameters), bind: face.value.bind, construction: face.value.construction,
                ...(rigMass && { analytic: true }),
              } }) : null;
              // Without a hinge the figure keeps the weights of its face, and the reason stands beside it.
              const reasons = [...(rigMass ? [] : unweighedParts(member)), ...[face, hinge].flatMap((
                result,
              ) => result === null ? [] :
                [...(result.success ? [] : result.errors), ...(result.warnings ?? [])]
                  .map((error) => ({ ...error, severity: "warning" as const })))];
              const made = figure(context, { input: {
                jaw: hinge?.success ? hinge.value : null,
                face: face?.success ? humanFaceMarks(face.value.parameters) : null,
                eyeTurn: face?.success ? face.value.parameters.head?.face?.eyeTurn : undefined,
                jointRanges: member.child("parameters")?.child("body")?.child("jointRanges")?.value,
                ageYears: member.field("prior")?.value?.ageYears ?? member.child("parameters")?.child("body")?.child("ageYears")?.value,
                rig: rig.value, bones: bones.value,
                weights: rigMass
                  ? { observations: undefined, massKg: undefined, prior: undefined }
                  : {
                      observations: observations?.length ? observations : undefined,
                      massKg: member.field("massKg")?.value, prior: member.field("prior")?.value,
                    },
                ...(rigMass && { mass: rigMass }),
                // A generated person has every measure. One with joints of their own has those that were taken.
                sex: cached?.success ? cached.value.measures.sex : anatomy?.child("sex")?.value,
                stature: cached?.success ? cached.value.measures.stature : anatomy?.child("stature")?.value,
              } });
              if (!made.success) return made;
              const declared = face?.success ? undefined : member.field("branches")?.value;
              const admitted = declared?.length ? admitFigureBranches(
                declared, new Set(made.value.links.map(({ id }) => id)), "human.rig",
              ) : undefined;
              const branches = face?.success ? face.value.branches : admitted?.value;
              const value = branches?.length ? extendFigureRig(made.value, branches).rig : made.value;
              return {
                ...made, value: { ...value, id: member.id },
                warnings: [...reasons, ...(made.warnings ?? []), ...admitted?.warnings ?? []],
              };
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

/** The bind already places the head. Posture and joint limits do not shape the teeth or lips. */
function jawParameters(
  { body: { anatomy, ageYears }, head, extremities, design }: Parameters<typeof humanJawJoint>[0]["parameters"],
): Parameters<typeof humanJawJoint>[0]["parameters"] {
  return {
    body: { anatomy, ...(ageYears !== undefined && { ageYears }) },
    head,
    ...(extremities && { extremities }),
    ...(design && { design }),
  };
}

interface IPolygon {
  readonly rig: IAutoMovieHumanSharedSkeleton;
  readonly observations: readonly IAutoMovieHumanInput.IObservation[];
}

/** What decides which parts of the polygon man may meet. */
interface IPolygonProfile extends IPolygon {
  readonly branches: readonly IAutoMovieHumanBranch[] | undefined;
  readonly jointRanges: readonly IAutoMovieHumanJointRange[] | undefined;
}

interface IPolygonParts {
  readonly person: IHumanHumanoid;
  readonly bones: IAutoMovieModelProducts["polygonBind"];
  readonly parts: IAutoMovieModelProducts["polygonModules"];
  readonly extra: ReturnType<typeof humanPolygonAttachments>["value"];
}

interface IPolygonModel extends IPolygonProfile {
  readonly eyeTurn: IAutoMovieHumanEyeTurn | undefined;
  readonly look: IAutoMovieHumanPolygonLook | undefined;
}

interface ISolids {
  readonly layout: ReturnType<typeof humanSegmentLayout>;
  readonly joints: IAutoMovieModelProducts.IHumanoid["joints"];
  readonly bones: IAutoMovieModelProducts["polygonBind"];
}

interface ISegments {
  readonly shape: ISolids;
  readonly observations: readonly IAutoMovieHumanInput.ISegmentMass[] | undefined;
  readonly massKg: number | undefined;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
  /** Millimetres. */
  readonly stature: number | undefined;
}

interface IFigure {
  readonly rig: IAutoMovieHumanSharedSkeleton;
  readonly bones: IAutoMovieModelProducts["polygonBind"];
  /** What is known of the person's weight. */
  readonly weights: Pick<ISegments, "observations" | "massKg" | "prior">;
  /** Skip segment volume, mass, and inertia calculation on pure geometric animation rigs. */
  readonly mass?: "omit" | "rig";
  readonly sex: IAutoMovieHumanBodyAnatomy["sex"];
  readonly stature: number | undefined;
  /** The hinge of the jaw, or `null` where it cannot be placed. */
  readonly jaw: IHumanJawJoint | null;
  /** Nose and ears, or `null` where the head was not measured. */
  readonly face: IHumanFaceMarks | null;
  /** How far the eyes turn, where the person's own is known. */
  readonly eyeTurn: IAutoMovieHumanEyeTurn | undefined;
  /** Joints that go otherwise than usual, where that is stated. */
  readonly jointRanges: readonly IAutoMovieHumanJointRange[] | undefined;
  /** Completed years, by the prior or else by the measures of the person. */
  readonly ageYears: number | undefined;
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

/** Products that are drawn as well as they can be beside what is wrong with them. */
type AutoMovieDrawnProduct = "scene" | "polygonBind" | "polygonModules" | "polygon"
  | "skin" | "appearance";

type IProjection<Name extends keyof IAutoMovieModelProducts> = IAutoMovieResult<
  IAutoMovieModelProducts[Name], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieModelProducts[Name & AutoMovieDrawnProduct] | null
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

/** Tell that the masses of a person whose joints were measured come from part volumes, where no part was weighed. */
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
    ...humanFinding("human.segments", "unsupported", ["segmentMasses"],
      "measured masses for every physical carrier, including the fingers",
      "The joints of this person were measured, but no part was weighed. Part volumes distribute the masses."),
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
