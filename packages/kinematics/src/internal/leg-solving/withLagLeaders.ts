import type { ILooseRequest } from "../loose-running/ILooseRequest";

/** Add the runs moving a leader to requests that follow it by lag. */
export function withLagLeaders(
  requests: readonly ILooseRequest[],
  bodies: number,
  lags: (part: ILooseRequest.IMember["part"]) => boolean,
): readonly ILooseRequest[] {
  const moving = new Map<number, number[]>();
  const follows = requests.map(({ members }, number) => {
    let lag = true;
    for (const { part } of members) {
      if (lags(part)) continue;
      lag = false;
      const list = moving.get(part.body);
      if (!list) moving.set(part.body, [bodies + number]);
      else if (list.at(-1) !== bodies + number) list.push(bodies + number);
    }
    return lag;
  });
  return requests.map((request, i) => {
    if (!follows[i]) return request;
    const runs = new Set<number>();
    for (const body of request.leaders)
      for (const run of moving.get(body) ?? []) runs.add(run);
    if (!runs.size) return request;
    const ordered = [...runs].sort((a, b) => a - b);
    return { ...request, leaders: Int32Array.of(...request.leaders, ...ordered) };
  });
}
