import {
  type IAutoMovieServiceAnalysisSupport,
  type IAutoMovieServiceCheckReport,
  AutoMovieServiceDiscipline,
  IAutoMovieServicePenetration,
  IAutoMovieBuiltBoundary,
} from "@automovie/interface";
import {
  AutoMovieEngineBuiltEnvironment,
} from "../../architecture/AutoMovieEngineBuiltEnvironment";

/** Report the service checks supported by the supplied declarations. */
export function serviceAnalysisSupport(
  props: IAutoMovieServiceAnalysisSupport.IProps,
): IAutoMovieServiceCheckReport[] {
  const disciplines: AutoMovieServiceDiscipline[] = [];
  for (const system of props.network.systems)
    if (!disciplines.includes(system.discipline))
      disciplines.push(system.discipline);
  const located: boolean = props.environment.spaces.some(
    AutoMovieEngineBuiltEnvironment.spaceStatesVolume,
  );
  // A boundary that does not resolve is faceless too, and naming the boundary
  // the sleeve claimed is more use than naming nothing; the validator reports
  // the dangling reference itself, on its own path.
  const faceless: string | undefined = props.network.penetrations.find(
    (sleeve: IAutoMovieServicePenetration): boolean =>
      props.environment.boundaries.find(
        (boundary: IAutoMovieBuiltBoundary): boolean =>
          boundary.id === sleeve.boundary,
      )?.face === undefined,
  )?.boundary;
  return [
    {
      check: "port-connectivity",
      status: "supported",
      reason:
        "every port is required to carry a run and every node to be reached from its system root",
    },
    {
      check: "medium-direction-unit",
      status: "supported",
      reason:
        "a port must repeat its system's medium and unit, and a run must leave an out port and enter an in port",
    },
    {
      check: "segment-clash",
      status: "supported",
      reason:
        "runs are compared by radius-padded span boxes. Pairs sharing an endpoint node are exempt along their full routes",
    },
    {
      check: "maintenance-envelope",
      status: "supported",
      reason:
        "a node's access volume is checked against every run that does not terminate on it",
    },
    located
      ? {
          check: "node-placement",
          status: "supported",
          reason:
            "every node whose logical space declares a volume, and every port that node offers a run, is held inside it",
        }
      : {
          check: "node-placement",
          status: "unsupported",
          reason:
            "no logical space of this building declares a volume, so nothing can be shown to stand inside or outside one",
        },
    located
      ? {
          check: "boundary-penetration",
          status: "supported",
          reason:
            "a run leaving the logical space it was in must cite a sleeve on a boundary of one of those spaces",
        }
      : {
          check: "boundary-penetration",
          status: "unsupported",
          reason:
            "no logical space of this building declares a volume, so there is nothing a run can be seen to leave",
        },
    faceless === undefined
      ? {
          check: "penetration-on-boundary-face",
          status: "supported",
          reason:
            "every boundary a sleeve pierces carries a face, so each sleeve is held inside that face's outline and thickness",
        }
      : {
          check: "penetration-on-boundary-face",
          status: "unsupported",
          reason: `boundary "${faceless}" declares no face, so the sleeves through it can only be placed on the runs that cite them`,
        },
    {
      check: "waterproof-coverage",
      status: "supported",
      reason:
        "a wet zone must cover every boundary of its space and declare every handover to a drier one",
    },
    ...disciplines.map(
      (
        discipline: string,
      ): { check: string; status: "unsupported"; reason: string } => ({
        check: `${discipline}-performance`,
        status: "unsupported" as const,
        reason: `no ${discipline} solver runs here; capacity is compared against declared demand only, and pressure, head, voltage drop and throw are not computed`,
      }),
    ),
  ];
}
