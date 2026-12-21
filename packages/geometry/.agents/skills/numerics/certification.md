# Certification

A branch on a computed sign is only as reliable as that sign. Floating-point evaluation near zero can return either sign, so a predicate whose answer changes topology, contact or admission needs a certified sign or an enclosure that excludes zero.

## Exact signs

Every finite binary64 value is a dyadic rational $x=m\cdot2^{e}$ with integer $m$. Decompose each factor, multiply significands and add exponents, then shift all products to their least common exponent. The integer sum then has the exact sign of the sum of products.

Use this for orientation, side and coincidence tests whose operands are finite inputs.

## Enclosures

Round each interval operation outward to the adjacent representable value, so the result contains the exact one.

## Roots on an interval

Isolate distinct roots before refining them. Convert coefficients to exact integers, take the square-free part and count the distinct roots on the interval from the sign changes of its Sturm sequence, with neither endpoint a root.

Seed narrow intervals from closed-form estimates and keep each only when the count certifies it. Split the widest undecided interval next.
