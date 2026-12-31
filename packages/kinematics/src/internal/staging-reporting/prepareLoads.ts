import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { frameParts } from "../motion-measuring/frameParts";
import { keepBearings } from "../motion-measuring/keepBearings";
import { prepareBearingMeasure } from "../motion-measuring/prepareBearingMeasure";

type IContacts = Map<number, Map<number, IAutoMovieStagedRelation[]>>;

/** Share only the load readers and incidence lists actually requested by this report. */
export function prepareLoads(
  context: IMeasureContext,
  supplied?: ReturnType<typeof keepBearings>,
): ILoadReaders {
  let contacts: IContacts | undefined;
  let flights: Map<number, IAutoMovieMotionInterval[]> | undefined;
  let measure = supplied;
  return {
    get measure() {
      measure ??= keepBearings(prepareBearingMeasure(context));
      return measure;
    },
    contactsAt: (body: number, site: number) => {
      contacts ??= indexContacts(context.motion.relations);
      return contacts.get(body)?.get(site);
    },
    flightsOf: (body: number, masses: readonly IAutoMovieResolvedMass[]) => {
      if (flights === undefined) {
        flights = new Map();
        for (const { bodies, load, interval } of masses) {
          if (load !== null) continue;
          for (const number of bodies) {
            const list = flights.get(number);
            if (list) list.push(interval);
            else flights.set(number, [interval]);
          }
        }
      }
      return flights.get(body) ?? [];
    },
  };
}

interface ILoadReaders {
  readonly measure: ReturnType<typeof keepBearings>;
  readonly contactsAt: (body: number, site: number) => readonly IAutoMovieStagedRelation[] | undefined;
  readonly flightsOf: (body: number, masses: readonly IAutoMovieResolvedMass[]) => readonly IAutoMovieMotionInterval[];
}

/** A relation can name the same site from both ends or through nested frames. */
function indexContacts(relations: readonly IAutoMovieStagedRelation[]): IContacts {
  const contacts: IContacts = new Map();
  for (const relation of relations) {
    const seen = new Set<IAutoMovieStagedRelation[]>();
    for (const frame of [relation.a, relation.b])
      for (const part of frameParts(frame)) {
        if (part.type === "derived" || part.site < 0) continue;
        let sites = contacts.get(part.body);
        if (sites === undefined) {
          sites = new Map();
          contacts.set(part.body, sites);
        }
        let list = sites.get(part.site);
        if (list === undefined) {
          list = [];
          sites.set(part.site, list);
        }
        if (!seen.has(list)) {
          seen.add(list);
          list.push(relation);
        }
      }
  }
  return contacts;
}
