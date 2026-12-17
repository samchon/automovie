# Placement

These rules govern the services that place a model at given joint values.

Prepare local shape, pivots and site frames once per set of dimensions. Evaluate travel from rest for the requested parts, their ancestors and the joints coupled to them.

## Place a part

For a handle on a hinged door, rotate the local grip about the hinge and apply the parent's placement. Keep the handle dimensions fixed. A change in door angle can change the clearance around the grip.

## Check coupling

Use the complete pose calculation when a held span or changed anchor can alter the answer beyond the selected chain. Preserve its travel checks and refusal behavior.
