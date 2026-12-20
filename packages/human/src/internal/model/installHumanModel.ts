import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanInput,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanAnthropometry } from "./humanAnthropometry";
import { humanFinding } from "./humanFinding";
import { humanJointTable } from "./humanJointTable";
import { humanKinematics } from "./humanKinematics";
import { humanObservedSkeleton } from "./humanObservedSkeleton";
import { humanResult } from "./humanResult";

/** Register independent, content-keyed reads. Only the enclosing request sees the source. */
export function installHumanModel(
  registry: IAutoMovieCompilerRegistry,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel {
  const body: IQuery<IBody, "anthropometry"> = registry.register<IBody, IAutoMovieModelProducts.IAnthropometry, IAutoMovieModelReader.Finding, "content">({
    name: "human.anthropometry", keying: "content",
    execute: (_context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IBody>): IProjection<"anthropometry"> =>
      humanResult("human.anthropometry", humanAnthropometry(key.input.anatomy, key.input.prior)),
  });
  const skeleton: IQuery<readonly IAutoMovieHumanInput.IObservation[], "skeleton"> = registry.register<readonly IAutoMovieHumanInput.IObservation[], IAutoMovieHumanSharedSkeleton, IAutoMovieModelReader.Finding, "content">({
    name: "human.skeleton", keying: "content",
    execute: (_context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<readonly IAutoMovieHumanInput.IObservation[]>): IProjection<"skeleton"> =>
      humanResult("human.skeleton", humanObservedSkeleton(key.input)),
  });
  const table: IQuery<IAutoMovieHumanSharedSkeleton, "jointTable"> = registry.register<IAutoMovieHumanSharedSkeleton, IAutoMovieHumanJointTable, IAutoMovieModelReader.Finding, "content">({
    name: "human.jointTable", keying: "content",
    execute: (_context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IAutoMovieHumanSharedSkeleton>): IProjection<"jointTable"> =>
      ({ success: true, value: humanJointTable(key.input) }),
  });
  return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerModel => {
    function product<const Request extends IAutoMovieCompilerModel.IProduct>(
      ...args: Request
    ): IAutoMovieResult<IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null> {
      const [source, demand]: IAutoMovieCompilerModel.IProduct = args;
      return request.run<IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieModelReader.Finding>(
        site(source),
        (context: IAutoMovieCompilerQueryContext): IProjection<Request[1]["type"]> => {
          const results: IProjections = {
            anthropometry: (): IProjection<"anthropometry"> => {
              const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined = find(context, source);
              if (!member) return unavailable("anthropometry", "a registered Human");
              return body(context, { type: "content", input: {
                anatomy: member.child("parameters")!.child("body")!.child("anatomy")!.value,
                prior: member.field("prior")?.value,
              } });
            },
            skeleton: (): IProjection<"skeleton"> => {
              const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined = find(context, source);
              if (!member) return unavailable("skeleton", "a registered Human");
              return skeleton(context, { type: "content", input: member.field("observations")?.value ?? [] });
            },
            jointTable: (): IProjection<"jointTable"> => {
              const rig: IProjection<"skeleton"> = results.skeleton!();
              if (!rig.success) return rig;
              return table(context, { type: "content", input: rig.value });
            },
            control: (): IProjection<"control"> => {
              if (demand.type !== "control") return unavailable("control", "a channel");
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
              if (demand.type !== "kinematics") return unavailable("kinematics", "a clinical pose");
              const rig: IProjection<"skeleton"> = results.skeleton!();
              if (!rig.success) return rig;
              const joints: IProjection<"jointTable"> = table(context, { type: "content", input: rig.value });
              if (!joints.success) return joints;
              return humanResult("human.kinematics", humanKinematics(rig.value, joints.value, demand));
            },
          };
          function read<Name extends keyof IAutoMovieModelProducts>(name: Name): IProjection<Name> {
            const operation: (() => IProjection<Name>) | undefined = results[name];
            return operation ? operation() : unavailable(name, `supported Human ${name} inputs`);
          }
          return read<Request[1]["type"]>(demand.type);
        },
      );
    }
    return {
      product,
      compile: (source: IAutoMovieCompilerModel.ISource) =>
        request.run<IAutoMovieModelPublication, IAutoMovieModelReader.Finding>(site(source),
          () => unavailable("compile", "a physical Human with sourced directional drives")),
      prepare: (source: IAutoMovieCompilerModel.ISource | IAutoMovieModelPublication) =>
        request.run<IAutoMovieModelReader, IAutoMovieModelReader.Finding>(site(source),
          () => unavailable("prepare", "a physical Human publication")),
    };
  };
}

interface IBody {
  readonly anatomy: IAutoMovieHumanBodyAnatomy;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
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
    success: false, value: null,
    errors: [humanFinding("human." + name, "unsupported", [], expected, `Cannot resolve ${name} without ${expected}.`)],
  };
}

function site(source: IAutoMovieCompilerModel.IProduct[0]): IAutoMovieCompilerRequest.ISite {
  if (typeof source === "string") return { selection: { target: "human", id: source } };
  if ("target" in source) return { selection: source };
  return "type" in source ? { local: source } : {};
}

function find(
  context: IAutoMovieCompilerQueryContext,
  source: IAutoMovieCompilerModel.IProduct[0],
): IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined {
  if (typeof source === "string") return context.member("human", source);
  if ("target" in source) return source.target === "human" ? context.member("human", source.id, source.scope) : undefined;
  return "type" in source && source.type === "human" ? context.member("human", source.id) : undefined;
}
