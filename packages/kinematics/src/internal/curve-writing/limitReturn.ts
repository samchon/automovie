/**
 * Keep the course endpoints at which a linear correction can most exceed
 * the permitted acceleration. A correction c + m t adds the same c at every
 * endpoint. Each upper excess therefore has slope t as a function of m.
 * For the lower excess use -m. Endpoints arrive in order of increasing t.
 */
export function limitReturn(limit: number, side: 1 | -1) {
  const hull: IPoint[] = [];
  return {
    add(point: IEndpoint): void {
      const height: number = side * point.base - Math.max(limit, Math.abs(point.base));
      let last: IPoint | undefined = hull.at(-1);
      if (last && point.at === last.point.at) {
        if (last.height >= height) return;
        hull.pop();
        last = hull.at(-1);
      }
      // A middle line whose two intersections come in reverse order
      // cannot lead for any slope of the correction.
      while (last && hull.length > 1) {
        const earlier: IPoint = hull[hull.length - 2]!;
        if ((earlier.height - last.height) * (point.at - last.point.at)
          < (last.height - height) * (last.point.at - earlier.point.at)) break;
        hull.pop();
        last = earlier;
      }
      hull.push({ point, height });
    },
    worst(slope: number): IEndpoint {
      let low: number = 0;
      let high: number = hull.length - 1;
      while (low < high) {
        const middle: number = Math.floor((low + high) / 2);
        const a: IPoint = hull[middle]!;
        const b: IPoint = hull[middle + 1]!;
        if (side * slope * (b.point.at - a.point.at) > a.height - b.height)
          low = middle + 1;
        else high = middle;
      }
      return hull[low]!.point;
    },
  };
}

interface IEndpoint {
  readonly at: number;
  readonly base: number;
}

interface IPoint {
  readonly point: IEndpoint;
  readonly height: number;
}
