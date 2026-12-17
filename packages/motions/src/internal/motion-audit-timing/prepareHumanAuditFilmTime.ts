/** Map span-local time to film seconds, including the exact final endpoint. */
export function prepareHumanAuditFilmTime(
  start: number,
  end: number,
): IHumanAuditFilmTime {
  const duration: number = end - start;
  return {
    duration,
    absolute: (t: number): number => (t === duration ? end : start + t),
  };
}

interface IHumanAuditFilmTime {
  duration: number;
  absolute: (t: number) => number;
}
