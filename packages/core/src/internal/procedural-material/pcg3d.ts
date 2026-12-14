export function pcg3d(
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  let a: number = (Math.imul(x >>> 0, 1664525) + 1013904223) >>> 0;
  let b: number = (Math.imul(y >>> 0, 1664525) + 1013904223) >>> 0;
  let c: number = (Math.imul(z >>> 0, 1664525) + 1013904223) >>> 0;
  a = (a + Math.imul(b, c)) >>> 0;
  b = (b + Math.imul(c, a)) >>> 0;
  c = (c + Math.imul(a, b)) >>> 0;
  a = (a ^ (a >>> 16)) >>> 0;
  b = (b ^ (b >>> 16)) >>> 0;
  c = (c ^ (c >>> 16)) >>> 0;
  a = (a + Math.imul(b, c)) >>> 0;
  b = (b + Math.imul(c, a)) >>> 0;
  c = (c + Math.imul(a, b)) >>> 0;
  return [a, b, c];
}
