import { leadingNumber } from "./leadingNumber";

/** Compare relative paths by exact leading numbers, then code units, one folder at a time. */
export function compareReadingOrder(): (left: string, right: string) => number {
  const paths = new Map<string, string[]>();
  const numbers = new Map<string, bigint | undefined>();
  function parts(file: string): string[] {
    let names = paths.get(file);
    if (names === undefined) {
      names = file.split("/");
      paths.set(file, names);
    }
    return names;
  }
  function order(name: string): bigint | undefined {
    if (!numbers.has(name)) numbers.set(name, leadingNumber(name));
    return numbers.get(name);
  }
  return (left, right) => {
    const a = parts(left);
    const b = parts(right);
    for (let i = 0; i < Math.min(a.length, b.length); ++i) {
      const first = a[i]!;
      const second = b[i]!;
      if (first === second) continue;
      const x = order(first);
      const y = order(second);
      if (x === y) return first < second ? -1 : 1;
      if (x === undefined) return 1;
      if (y === undefined) return -1;
      return x < y ? -1 : 1;
    }
    return a.length - b.length;
  };
}
