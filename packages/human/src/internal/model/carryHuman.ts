import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_MEASURES } from "./HUMAN_MEASURES";
import { humanFinding } from "./humanFinding";
import { humanSiteBone } from "./humanSiteBone";
import { readHumanScope } from "./readHumanScope";

/**
 * Read what a model mounted on a person or a skin needs: the asked measures, the joints of
 * the T-pose, the asked site and the solids that it comes to rest against.
 *
 * Each of them is read alone, so one that is missing leaves the others. What several of them
 * tell of the same person is told once.
 */
export function carryHuman(
  request: Pick<IAutoMovieCompilerRequest, "run">,
  product: IAutoMovieCompilerModel["product"],
  carrier: Parameters<Carry>[0],
  { names, site, solids }: IAutoMovieCompilerModelProvider.ICarrying,
): ReturnType<Carry> {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const heard: Set<string> = new Set();
  const measured: Record<string, IAutoMovieCompilerModelProvider.IMeasure> = {};
  const person: IAutoMovieCompilerSelection<"human"> | null = carrier.target === "skin"
    ? take(findPerson(request, { ...carrier, target: "skin" }))
    : { ...carrier, target: "human" };
  if (person === null)
    return answer({ measured, bones: null, site: null, solids: null, unknown: false });
  for (const name of names) {
    if (!isMeasure(name)) continue;
    const value: number | null = take(
      product(person, { type: "bodyMeasure", name }),
    );
    if (value !== null)
      measured[name] =
        { value, unit: HUMAN_MEASURES[name].type === "mass" ? "kg" : "m" };
  }
  const unknown: boolean = site !== null && humanSiteBone(site) === null;
  const frame: IAutoMovieModelProducts.ISite | null = site !== null && !unknown
    ? take(product(person, { type: "site", site }))
    : null;
  const rig: IAutoMovieModelProducts.IHumanoid | null = site !== null && frame === null
    ? null
    : take(product(person, { type: "humanoid" }));
  return answer({
    measured,
    bones: rig && rig.bones,
    site: frame,
    solids: solids ? take(product(person, { type: "solids" })) : null,
    unknown,
  });

  function take<Part>(
    result: IAutoMovieResult<Part, Finding, Part | null>,
  ): Part | null {
    if (!result.success) collect(result.errors, errors);
    if (result.warnings) collect(result.warnings, warnings);
    return result.value;
  }
  function collect(items: readonly Finding[], into: Finding[]): void {
    for (const error of items) {
      const key: string = JSON.stringify([
        error.severity,
        error.producer,
        error.segments,
        error.reason,
      ]);
      if (!heard.has(key)) into.push(error);
      heard.add(key);
    }
  }
  function answer(
    value: IAutoMovieCompilerModelProvider.ICarrier,
  ): ReturnType<Carry> {
    const notices = warnings.length ? { warnings } : {};
    return errors.length > 0
      ? { success: false, value, errors, ...notices }
      : { success: true, value, ...notices };
  }
}
type Finding = IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">;

type Carry = NonNullable<IAutoMovieCompilerModelProvider.IView["carry"]>;

/** Find the person on whom a skin lies, as a selection. */
function findPerson(
  request: Pick<IAutoMovieCompilerRequest, "run">, skin: IAutoMovieCompilerSelection<"skin">,
): IAutoMovieResult<IAutoMovieCompilerSelection<"human">, Finding, null> {
  return request.run<IAutoMovieCompilerSelection<"human">, IAutoMovieModelReader.Finding>({ selection: skin }, (
    context,
  ) => {
    const outer: readonly IAutoMovieCompilerOwner[] = skin.scope ?? [];
    const human = context.member("skin", skin.id, outer)?.field("human")?.value;
    const own: readonly IAutoMovieCompilerOwner[] = [...outer, { type: "skin", id: skin.id }];
    const person: IAutoMovieCompilerSelection<"human"> | undefined = human && readHumanScope(
      own, human.type === "reference" ? human.scope : own,
      (scope) => (context.member("human", human.id, scope) ? { target: "human", id: human.id, scope } : undefined),
    );
    return person ? { success: true, value: person } : {
      success: false, value: null,
      errors: [humanFinding("human.carrier", "reference", [], "a declared skin on a declared Human",
        human ? `The Human ${human.id} of the skin ${skin.id} is missing.` : `Missing skin ${skin.id}.`, skin.id)],
    };
  });
}

function isMeasure(name: string): name is keyof typeof HUMAN_MEASURES {
  return Object.hasOwn(HUMAN_MEASURES, name);
}
