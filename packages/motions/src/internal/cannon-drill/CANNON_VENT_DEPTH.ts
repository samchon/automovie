/**
 * Depth along the 6-pdr Model 1839-1844 vent from its outer orifice through the
 * breech metal to the bore, metres: breech base-ring diameter 10.3 in, bore
 * 3.67 in (1862 Ordnance Manual, p. 19), vent inclined 80 degrees to the bore
 * axis, giving `(10.3 - 3.67) / 2 in / sin(80 deg)`.
 */
export const CANNON_VENT_DEPTH: number =
  (((10.3 - 3.67) / 2) * 0.0254) / Math.sin((80 * Math.PI) / 180);
